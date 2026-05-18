'use strict';
const { query } = require('../database/db');
const { logger } = require('../middleware/logger');
const { setSession, clearSession, updateStats, addCoins, getProfile, getActiveVip } = require('../utils/helpers');
const { messages } = require('../utils/messages');
const { activeChatKeyboard } = require('../utils/keyboards');

// In-memory queue for fast matching
const waitingQueue = new Map(); // userId -> { prefs, joinedAt }

async function addToQueue(userId, preferences = {}) {
  const profile = await getProfile(userId);
  const vip = await getActiveVip(userId);
  
  waitingQueue.set(userId, {
    userId,
    preferences,
    vipLevel: vip?.vip_level || null,
    gender: profile?.gender,
    age: profile?.age,
    country: profile?.country,
    interests: profile?.interests || [],
    joinedAt: Date.now(),
  });
  
  // Also store in DB for persistence
  await query(`
    INSERT INTO match_queue (user_id, gender_pref, age_min, age_max, country_pref, match_type, vip_only, verified_only)
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
    ON CONFLICT (user_id) DO UPDATE SET
      gender_pref = EXCLUDED.gender_pref,
      match_type = EXCLUDED.match_type,
      queued_at = NOW()
  `, [
    userId,
    preferences.genderPref || 'both',
    preferences.ageMin || 13,
    preferences.ageMax || 99,
    preferences.country || null,
    preferences.matchType || 'random',
    preferences.vipOnly || false,
    preferences.verifiedOnly || false,
  ]);
  
  await setSession(userId, { state: 'queued' });
  logger.debug(`User ${userId} added to queue. Queue size: ${waitingQueue.size}`);
}

async function removeFromQueue(userId) {
  waitingQueue.delete(userId);
  await query(`DELETE FROM match_queue WHERE user_id = $1`, [userId]);
  await setSession(userId, { state: 'idle' });
}

async function findMatch(userId) {
  const userEntry = waitingQueue.get(userId);
  if (!userEntry) return null;
  
  const candidates = [];
  
  for (const [candidateId, candidateEntry] of waitingQueue.entries()) {
    if (candidateId === userId) continue;
    
    // Check compatibility
    const score = calculateCompatibility(userEntry, candidateEntry);
    if (score >= 0) {
      candidates.push({ id: candidateId, entry: candidateEntry, score });
    }
  }
  
  if (candidates.length === 0) return null;
  
  // VIP users get priority matching
  candidates.sort((a, b) => {
    const aPriority = getVipPriority(a.entry.vipLevel);
    const bPriority = getVipPriority(b.entry.vipLevel);
    if (bPriority !== aPriority) return bPriority - aPriority;
    return b.score - a.score;
  });
  
  return candidates[0];
}

function calculateCompatibility(user1, user2) {
  let score = 0;
  
  // Gender preference check
  const u1Pref = user1.preferences?.genderPref || 'both';
  const u2Pref = user2.preferences?.genderPref || 'both';
  
  const u1GenderOk = u1Pref === 'both' || u1Pref === user2.gender;
  const u2GenderOk = u2Pref === 'both' || u2Pref === user1.gender;
  
  if (!u1GenderOk || !u2GenderOk) return -1;
  
  // Common interests boost score
  const commonInterests = (user1.interests || []).filter(i =>
    (user2.interests || []).includes(i)
  );
  score += commonInterests.length * 20;
  
  // Same country bonus
  if (user1.country && user2.country && user1.country === user2.country) {
    score += 10;
  }
  
  // Age range check
  const u1AgeMin = user1.preferences?.ageMin || 13;
  const u1AgeMax = user1.preferences?.ageMax || 99;
  
  if (user2.age && (user2.age < u1AgeMin || user2.age > u1AgeMax)) return -1;
  
  score += 50; // Base compatibility
  return score;
}

function getVipPriority(level) {
  const priorities = { silver: 1, gold: 2, royal: 3, supreme: 4 };
  return priorities[level] || 0;
}

async function createMatch(bot, user1Id, user2Id, compatibility = 50) {
  // Remove both from queue
  waitingQueue.delete(user1Id);
  waitingQueue.delete(user2Id);
  await query(`DELETE FROM match_queue WHERE user_id IN ($1, $2)`, [user1Id, user2Id]);
  
  // Create match record
  const matchRes = await query(`
    INSERT INTO active_matches (user1_id, user2_id, compatibility_score)
    VALUES ($1, $2, $3) RETURNING id
  `, [user1Id, user2Id, compatibility]);
  
  const matchId = matchRes.rows[0].id;
  
  // Set sessions
  await Promise.all([
    setSession(user1Id, { state: 'chatting', matched_with: user2Id, match_id: matchId }),
    setSession(user2Id, { state: 'chatting', matched_with: user1Id, match_id: matchId }),
  ]);
  
  // Update stats
  await Promise.all([
    updateStats(user1Id, 'total_matches'),
    updateStats(user2Id, 'total_matches'),
  ]);
  
  // Notify both users
  const [profile1, profile2] = await Promise.all([
    getProfile(user1Id),
    getProfile(user2Id),
  ]);
  
  const matchMsg = messages.matchFound(null);
  const chatKeyboard = activeChatKeyboard();
  
  await Promise.all([
    bot.telegram.sendMessage(user1Id, matchMsg, { parse_mode: 'Markdown', ...chatKeyboard }).catch(() => {}),
    bot.telegram.sendMessage(user2Id, matchMsg, { parse_mode: 'Markdown', ...chatKeyboard }).catch(() => {}),
  ]);
  
  logger.info(`Match created: ${user1Id} <-> ${user2Id} (score: ${compatibility})`);
  return matchId;
}

async function disconnectMatch(bot, userId, reason = 'user') {
  const sessionRes = await query(`SELECT * FROM user_sessions WHERE user_id = $1`, [userId]);
  const session = sessionRes.rows[0];
  
  if (!session?.matched_with) return false;
  
  const partnerId = session.matched_with;
  const matchId = session.match_id;
  
  // End match in DB
  if (matchId) {
    await query(`UPDATE active_matches SET is_active = FALSE WHERE id = $1`, [matchId]);
  }
  
  // Clear both sessions
  await Promise.all([
    clearSession(userId),
    clearSession(partnerId),
  ]);
  
  // Notify partner
  try {
    await bot.telegram.sendMessage(
      partnerId,
      `❌ *Your chat partner has disconnected.*\n\n_Press 🔍 Start Matching to find a new match!_`,
      { parse_mode: 'Markdown' }
    );
  } catch {}
  
  return true;
}

async function relayMessage(bot, fromId, ctx) {
  const sessionRes = await query(`SELECT * FROM user_sessions WHERE user_id = $1`, [fromId]);
  const session = sessionRes.rows[0];
  
  if (session?.state !== 'chatting' || !session?.matched_with) return false;
  
  const partnerId = session.matched_with;
  const matchId = session.match_id;
  
  try {
    const msg = ctx.message;
    
    if (msg.text) {
      await bot.telegram.sendMessage(partnerId, `💬 ${msg.text}`);
    } else if (msg.photo) {
      const photo = msg.photo[msg.photo.length - 1];
      await bot.telegram.sendPhoto(partnerId, photo.file_id, { caption: msg.caption ? `📸 ${msg.caption}` : '📸' });
    } else if (msg.voice) {
      await bot.telegram.sendVoice(partnerId, msg.voice.file_id, { caption: '🎙️ Voice message' });
    } else if (msg.video) {
      await bot.telegram.sendVideo(partnerId, msg.video.file_id, { caption: msg.caption ? `📹 ${msg.caption}` : '📹' });
    } else if (msg.sticker) {
      await bot.telegram.sendSticker(partnerId, msg.sticker.file_id);
    } else if (msg.animation) {
      await bot.telegram.sendAnimation(partnerId, msg.animation.file_id, { caption: msg.caption || '🎞️' });
    } else if (msg.audio) {
      await bot.telegram.sendAudio(partnerId, msg.audio.file_id, { caption: '🎵 Audio' });
    } else if (msg.document) {
      await bot.telegram.sendDocument(partnerId, msg.document.file_id, { caption: '📄 File' });
    } else if (msg.video_note) {
      await bot.telegram.sendVideoNote(partnerId, msg.video_note.file_id);
    } else {
      return false;
    }
    
    // Track message in DB & update stats
    await query(`
      INSERT INTO chat_history (match_id, sender_id, message_type, content)
      VALUES ($1, $2, $3, $4)
    `, [matchId, fromId, msg.text ? 'text' : 'media', msg.text || '[media]']);
    
    await updateStats(fromId, 'total_messages');
    await addCoins(fromId, 1, 'Chat message reward', 'earn');
    
    return true;
  } catch (err) {
    logger.error(`Relay error: ${err.message}`);
    return false;
  }
}

// Periodic cleanup
setInterval(async () => {
  const now = Date.now();
  const TIMEOUT_MS = 120 * 1000; // 2 minutes
  
  for (const [userId, entry] of waitingQueue.entries()) {
    if (now - entry.joinedAt > TIMEOUT_MS) {
      waitingQueue.delete(userId);
      try {
        await query(`DELETE FROM match_queue WHERE user_id = $1`, [userId]);
        await setSession(userId, { state: 'idle' });
      } catch {}
    }
  }
}, 30000);

// Matchmaking processor - runs every 3 seconds
async function processMatchQueue(bot) {
  if (waitingQueue.size < 2) return;
  
  const processedPairs = new Set();
  
  for (const [userId] of waitingQueue.entries()) {
    if (processedPairs.has(userId)) continue;
    
    const match = await findMatch(userId);
    if (!match) continue;
    
    const partnerId = match.id;
    if (processedPairs.has(partnerId)) continue;
    
    processedPairs.add(userId);
    processedPairs.add(partnerId);
    
    await createMatch(bot, userId, partnerId, match.score).catch(err => {
      logger.error('Match creation error:', err);
    });
  }
}

module.exports = {
  addToQueue, removeFromQueue, findMatch,
  createMatch, disconnectMatch, relayMessage,
  processMatchQueue, waitingQueue,
};
