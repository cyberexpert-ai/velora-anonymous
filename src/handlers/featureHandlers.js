'use strict';
const { query } = require('../database/db');
const { Markup } = require('telegraf');
const {
  roomsMenuKeyboard, inRoomKeyboard, giftKeyboard, rewardsKeyboard,
  datingMenuKeyboard, datingCardKeyboard, exploreKeyboard, storiesKeyboard,
  aiAssistantKeyboard, funZoneKeyboard, voiceRoomsKeyboard, leaderboardKeyboard,
  eventsKeyboard, safetyKeyboard, socialHubKeyboard, vipMenuKeyboard,
  shopKeyboard, settingsKeyboard, supportKeyboard, backToMainKeyboard
} = require('../utils/keyboards');
const { messages, DIVIDER } = require('../utils/messages');
const {
  getUserFull, getWallet, getActiveVip, getProfile, getSession, setSession,
  safeEditOrReply, safeCbAnswer, updateStats, addCoins, addGems,
  randomElement, formatNumber, checkAndUpdateAchievement
} = require('../utils/helpers');
const {
  claimDailyBonus, processGiftSend, processVipPurchase, getLeaderboardData
} = require('../services/economy');
const {
  ROOMS, VOICE_ROOMS, AI_PICKUP_LINES, AI_ICEBREAKERS,
  TRUTH_QUESTIONS, DARE_CHALLENGES, NHIE_STATEMENTS, QUIZ_QUESTIONS,
  GIFTS, VIP_LEVELS, VIP_BENEFITS, FAQ_ITEMS, THEMES,
  COIN_PACKAGES, GEM_PACKAGES, EFFECT_PACKAGES, BOOST_PACKAGES
} = require('../utils/constants');

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 💬 ROOMS
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
async function showRoomsMenu(ctx) {
  await safeEditOrReply(ctx,
    `💬 *Anonymous Rooms*\n\n_Join a room and chat with multiple people!_\n\nPick a room below ↓`,
    { parse_mode: 'Markdown', ...roomsMenuKeyboard() }
  );
}

async function joinRoom(ctx, roomId) {
  const userId = ctx.from.id;
  await safeCbAnswer(ctx, `🚪 Joining room...`);
  
  const room = ROOMS[roomId];
  if (!room) return;
  
  await query(`
    INSERT INTO room_members (room_id, user_id) VALUES ($1, $2) ON CONFLICT DO NOTHING
  `, [roomId, userId]);
  
  await setSession(userId, { state: 'in_room', current_room: roomId });
  
  const memberRes = await query(
    `SELECT COUNT(*) as cnt FROM room_members WHERE room_id = $1`, [roomId]
  );
  const memberCount = memberRes.rows[0]?.cnt || 0;
  
  const recentRes = await query(`
    SELECT rm.content, rm.message_type, rm.created_at
    FROM room_messages rm WHERE rm.room_id = $1
    ORDER BY rm.created_at DESC LIMIT 5
  `, [roomId]);
  
  let recentMsgs = '';
  if (recentRes.rows.length > 0) {
    recentMsgs = '\n\n📜 *Recent:*\n' + recentRes.rows.reverse()
      .map(m => `• ${m.content || '[media]'}`)
      .join('\n');
  }
  
  await safeEditOrReply(ctx,
    `${room.emoji} *${room.name}*\n` +
    `_${room.desc}_\n\n` +
    `👥 Members online: *${memberCount}*\n\n` +
    `_Type a message to chat with everyone in this room!_` +
    recentMsgs,
    { parse_mode: 'Markdown', ...inRoomKeyboard(roomId) }
  );
}

async function leaveRoom(ctx) {
  const userId = ctx.from.id;
  const session = await getSession(userId);
  await safeCbAnswer(ctx, '🚪 Left the room');
  
  if (session?.current_room) {
    await query(`DELETE FROM room_members WHERE room_id = $1 AND user_id = $2`,
      [session.current_room, userId]);
  }
  await setSession(userId, { state: 'idle', current_room: null });
  await showRoomsMenu(ctx);
}

async function handleRoomMessage(bot, ctx) {
  const userId = ctx.from.id;
  const session = await getSession(userId);
  
  if (session?.state !== 'in_room' || !session?.current_room) return false;
  
  const roomId = session.current_room;
  const text = ctx.message?.text;
  
  if (!text) return false;
  
  // Save message
  await query(`
    INSERT INTO room_messages (room_id, user_id, message_type, content)
    VALUES ($1, $2, 'text', $3)
  `, [roomId, userId, text]);
  
  // Broadcast to room members (max 50 for performance)
  const membersRes = await query(`
    SELECT rm.user_id FROM room_members rm
    WHERE rm.room_id = $1 AND rm.user_id != $2
    LIMIT 50
  `, [roomId, userId]);
  
  const room = ROOMS[roomId];
  const profile = await getProfile(userId);
  const alias = profile?.display_name || 'Anonymous';
  
  const broadcastMsg = `${room?.emoji || '💬'} [${alias}]: ${text}`;
  
  for (const member of membersRes.rows) {
    try {
      await bot.telegram.sendMessage(member.user_id, broadcastMsg);
    } catch {}
  }
  
  return true;
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 🎁 GIFTS
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
async function showGiftMenu(ctx, targetId = null) {
  const userId = ctx.from.id;
  const wallet = await getWallet(userId);
  
  await safeEditOrReply(ctx,
    `🎁 *Gift Center*\n\n` +
    `💰 Your balance: 🪙 *${wallet.coins}* Coins\n\n` +
    `_Select a gift to send:_`,
    { parse_mode: 'Markdown', ...giftKeyboard(targetId) }
  );
}

async function sendGift(ctx, bot, toId, giftType) {
  const fromId = ctx.from.id;
  
  const gift = GIFTS[giftType];
  if (!gift) { await safeCbAnswer(ctx, '❌ Invalid gift', true); return; }
  
  const result = await processGiftSend(fromId, toId, giftType);
  
  if (!result.success) {
    if (result.reason === 'insufficient_coins') {
      await safeCbAnswer(ctx, `❌ Need ${result.needed} coins! You have ${result.have}.`, true);
      return;
    }
    await safeCbAnswer(ctx, '❌ Failed to send gift', true);
    return;
  }
  
  await safeCbAnswer(ctx, `${gift.emoji} Gift sent!`);
  
  // Notify sender
  await ctx.reply(messages.giftSent(gift.emoji, gift.name, gift.cost), { parse_mode: 'Markdown' });
  
  // Notify receiver (if not self and not anonymous match)
  if (toId && toId !== fromId && !String(toId).startsWith('match_')) {
    try {
      const profile = await getProfile(fromId);
      await bot.telegram.sendMessage(
        toId,
        messages.giftReceived(gift.emoji, gift.name, profile?.display_name || 'Someone'),
        { parse_mode: 'Markdown' }
      );
    } catch {}
  }
  
  await checkAndUpdateAchievement(bot, fromId, 'gift_10',
    (await query(`SELECT total_gifts_sent FROM user_stats WHERE user_id=$1`, [fromId])).rows[0]?.total_gifts_sent || 0
  );
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 🪙 REWARDS
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
async function showRewards(ctx) {
  const userId = ctx.from.id;
  const wallet = await getWallet(userId);
  const vip = await getActiveVip(userId);
  
  await safeEditOrReply(ctx,
    messages.walletInfo(wallet, vip),
    { parse_mode: 'Markdown', ...rewardsKeyboard() }
  );
}

async function claimDaily(ctx, bot) {
  const userId = ctx.from.id;
  const result = await claimDailyBonus(userId);
  
  if (!result.success) {
    await safeCbAnswer(ctx, '⏰ Already claimed today! Come back tomorrow.', true);
    return;
  }
  
  await safeCbAnswer(ctx, `🎁 +${result.coins} Coins!`);
  await safeEditOrReply(ctx,
    messages.dailyBonus(result.coins, result.gems, result.streak),
    { parse_mode: 'Markdown', ...rewardsKeyboard() }
  );
  
  // Check streak achievements
  if (result.streak >= 7) await checkAndUpdateAchievement(bot, userId, 'daily_7', result.streak);
  if (result.streak >= 30) await checkAndUpdateAchievement(bot, userId, 'daily_30', result.streak);
}

async function showWalletHistory(ctx) {
  const userId = ctx.from.id;
  const res = await query(`
    SELECT type, currency, amount, description, created_at
    FROM transactions WHERE user_id = $1
    ORDER BY created_at DESC LIMIT 10
  `, [userId]);
  
  let history = `📜 *Transaction History*\n\n${DIVIDER}\n`;
  
  if (res.rows.length === 0) {
    history += '_No transactions yet._\n';
  } else {
    for (const t of res.rows) {
      const sign = t.amount > 0 ? '+' : '';
      const emoji = t.type === 'earn' ? '🟢' : '🔴';
      history += `${emoji} ${sign}${t.amount} ${t.currency === 'coins' ? '🪙' : '💎'} — ${t.description || t.type}\n`;
    }
  }
  
  history += DIVIDER;
  await safeEditOrReply(ctx, history, { parse_mode: 'Markdown', ...backToMainKeyboard() });
}

async function showReferralLink(ctx) {
  const userId = ctx.from.id;
  const config = require('../config/config');
  const botUsername = config.bot.username;
  const link = `https://t.me/${botUsername}?start=ref_${userId}`;
  
  const refCount = await query(
    `SELECT COUNT(*) as cnt FROM referrals WHERE referrer_id = $1`, [userId]
  );
  const count = parseInt(refCount.rows[0]?.cnt) || 0;
  
  await safeEditOrReply(ctx,
    `👥 *Refer & Earn*\n\n${DIVIDER}\n` +
    `🔗 Your referral link:\n\`${link}\`\n\n` +
    `🪙 Earn *100 coins* per referral!\n` +
    `👥 Total referred: *${count}* friends\n` +
    `💰 Total earned: *${count * 100}* coins\n\n` +
    `_Share your link and start earning!_ 🚀\n${DIVIDER}`,
    { parse_mode: 'Markdown', ...backToMainKeyboard() }
  );
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 💎 VIP
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
async function showVipMenu(ctx) {
  const userId = ctx.from.id;
  const vip = await getActiveVip(userId);
  
  let statusText = vip
    ? `\n✅ *Current Plan:* ${vip.vip_level.toUpperCase()} VIP\n⏳ Expires: ${new Date(vip.expires_at).toLocaleDateString()}\n`
    : '\n❌ No active VIP\n';
  
  await safeEditOrReply(ctx,
    messages.vipPlans() + statusText,
    { parse_mode: 'Markdown', ...vipMenuKeyboard() }
  );
}

async function handleVipPurchase(ctx, level) {
  const userId = ctx.from.id;
  const vipConfig = VIP_LEVELS[level];
  const config = require('../config/config');
  
  await safeCbAnswer(ctx);
  
  await ctx.reply(
    `💎 *${vipConfig.label}*\n\n` +
    `💰 Price: ₹${vipConfig.price}/month\n\n` +
    `✨ *Benefits:*\n${VIP_BENEFITS[level].map(b => `• ${b}`).join('\n')}\n\n` +
    `━━━━━━━━━━━━━━\n` +
    `📲 *Payment Methods:*\n` +
    `• UPI: \`${config.payment.upiId}\`\n` +
    `• Amount: ₹${vipConfig.price}\n` +
    `• Ref: VIP_${level.toUpperCase()}_${userId}\n\n` +
    `_After payment, contact support with your transaction ID._\n` +
    `📩 @VeloraSupport`,
    {
      parse_mode: 'Markdown',
      ...Markup.inlineKeyboard([
        [Markup.button.callback('✅ I Have Paid', `vip:confirm:${level}`)],
        [Markup.button.callback('🔙 Back', 'menu:vip')],
      ])
    }
  );
}

async function showVipCompare(ctx) {
  await safeCbAnswer(ctx);
  
  let text = `✨ *VIP Plans Comparison*\n\n${DIVIDER}\n`;
  
  for (const [key, vip] of Object.entries(VIP_LEVELS)) {
    text += `\n${vip.label} — ₹${vip.price}/mo\n`;
    VIP_BENEFITS[key].forEach(b => { text += `  ✅ ${b}\n`; });
    text += '\n';
  }
  
  text += DIVIDER;
  
  await safeEditOrReply(ctx, text, { parse_mode: 'Markdown', ...vipMenuKeyboard() });
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 🛒 SHOP
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
async function showShop(ctx) {
  await safeEditOrReply(ctx,
    `🛒 *Premium Shop*\n\n_Enhance your Velora experience!_`,
    { parse_mode: 'Markdown', ...shopKeyboard() }
  );
}

async function showCoinShop(ctx) {
  await safeCbAnswer(ctx);
  let text = `🪙 *Buy Coins*\n\n${DIVIDER}\n`;
  
  COIN_PACKAGES.forEach(pkg => {
    text += `\n💰 *${pkg.coins} Coins*${pkg.bonus ? ` + ${pkg.bonus} Bonus` : ''} — ₹${pkg.price}`;
  });
  
  text += `\n\n${DIVIDER}\n_Contact @VeloraSupport to purchase_`;
  
  await safeEditOrReply(ctx, text, { parse_mode: 'Markdown', ...backToMainKeyboard() });
}

async function showGemShop(ctx) {
  await safeCbAnswer(ctx);
  let text = `💎 *Buy Gems*\n\n${DIVIDER}\n`;
  
  GEM_PACKAGES.forEach(pkg => {
    text += `\n✨ *${pkg.gems} Gems*${pkg.bonus ? ` + ${pkg.bonus} Bonus` : ''} — ₹${pkg.price}`;
  });
  
  text += `\n\n${DIVIDER}\n_Contact @VeloraSupport to purchase_`;
  
  await safeEditOrReply(ctx, text, { parse_mode: 'Markdown', ...backToMainKeyboard() });
}

async function showBoostShop(ctx) {
  await safeCbAnswer(ctx);
  let text = `🚀 *Profile Boosts*\n\n${DIVIDER}\n`;
  
  BOOST_PACKAGES.forEach(pkg => {
    text += `\n${pkg.name}\n_${pkg.desc}_\n💰 ${pkg.cost_coins ? `${pkg.cost_coins} 🪙` : `${pkg.cost_gems} 💎`}\n`;
  });
  
  await safeEditOrReply(ctx, text, { parse_mode: 'Markdown', ...backToMainKeyboard() });
}

async function showThemeShop(ctx) {
  await safeCbAnswer(ctx);
  let text = `🎨 *Themes*\n\n${DIVIDER}\n`;
  
  for (const [name, theme] of Object.entries(THEMES)) {
    text += `\n${theme.emoji} *${name}*`;
  }
  
  text += `\n\n${DIVIDER}\n_Select your theme in ⚙ Settings → 🎨 Theme_`;
  
  await safeEditOrReply(ctx, text, { parse_mode: 'Markdown', ...backToMainKeyboard() });
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// ❤️ DATING HUB
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
async function showDatingHub(ctx) {
  await safeEditOrReply(ctx,
    `❤️ *Dating Hub*\n\n_Find your perfect match with AI-powered dating!_\n\n` +
    `💕 Swipe profiles, like users, and get matched!\n` +
    `🌟 Super Like for instant attention!\n` +
    `🧠 AI analyses compatibility scores`,
    { parse_mode: 'Markdown', ...datingMenuKeyboard() }
  );
}

async function browseDating(ctx) {
  const userId = ctx.from.id;
  await safeCbAnswer(ctx);
  
  const profile = await getProfile(userId);
  
  // Get a user to show
  const res = await query(`
    SELECT p.*, us.popularity_score, v.vip_level
    FROM profiles p
    LEFT JOIN user_stats us ON us.user_id = p.user_id
    LEFT JOIN vip_subscriptions v ON v.user_id = p.user_id AND v.is_active = TRUE
    WHERE p.user_id != $1
      AND p.is_profile_complete = TRUE
      AND p.user_id NOT IN (
        SELECT to_user_id FROM likes WHERE from_user_id = $1
      )
      AND p.user_id NOT IN (
        SELECT blocked_id FROM blocked_users WHERE user_id = $1
      )
    ORDER BY RANDOM() LIMIT 1
  `, [userId]);
  
  if (!res.rows[0]) {
    await ctx.reply(
      `😔 *No more profiles!*\n\nYou've seen everyone for now. Come back later!\n\n_💡 Broaden your preferences or try again soon._`,
      { parse_mode: 'Markdown', ...datingMenuKeyboard() }
    );
    return;
  }
  
  const target = res.rows[0];
  const card = messages.profileCard(target, { popularity_score: target.popularity_score }, target.vip_level ? { vip_level: target.vip_level } : null);
  
  if (target.photo_file_id) {
    try {
      await ctx.deleteMessage().catch(() => {});
      await ctx.replyWithPhoto(target.photo_file_id, {
        caption: card,
        parse_mode: 'Markdown',
        ...datingCardKeyboard(target.user_id)
      });
      return;
    } catch {}
  }
  
  await ctx.reply(card, { parse_mode: 'Markdown', ...datingCardKeyboard(target.user_id) });
}

async function handleDatingAction(ctx, action, targetId) {
  const userId = ctx.from.id;
  
  switch (action) {
    case 'like':
    case 'superlike': {
      await safeCbAnswer(ctx, action === 'superlike' ? '🌟 Super Liked!' : '❤️ Liked!');
      
      await query(`
        INSERT INTO likes (from_user_id, to_user_id, like_type) VALUES ($1, $2, $3)
        ON CONFLICT (from_user_id, to_user_id) DO NOTHING
      `, [userId, targetId, action]);
      
      // Check mutual like
      const mutual = await query(`
        SELECT id FROM likes WHERE from_user_id = $1 AND to_user_id = $2
      `, [targetId, userId]);
      
      if (mutual.rows.length > 0) {
        // Match!
        await query(`
          INSERT INTO dating_matches (user1_id, user2_id, compatibility)
          VALUES ($1, $2, 85) ON CONFLICT DO NOTHING
        `, [userId, targetId]);
        
        await ctx.reply(`💕 *It's a Match!*\n\nYou and this person both liked each other!\n\n_Start chatting now! 💬_`, { parse_mode: 'Markdown' });
        try {
          await ctx.telegram.sendMessage(targetId,
            `💕 *It's a Match!*\n\nSomeone you liked also liked you back!\n\n_Start chatting now! 💬_`,
            { parse_mode: 'Markdown' }
          );
        } catch {}
      }
      
      await updateStats(userId, 'total_likes_sent');
      await updateStats(targetId, 'total_likes_received');
      await browseDating(ctx); // Show next
      break;
    }
    
    case 'pass':
      await safeCbAnswer(ctx, '💔 Passed');
      await browseDating(ctx);
      break;
      
    case 'profile':
      await safeCbAnswer(ctx);
      await showUserProfile(ctx, targetId);
      break;
  }
}

async function showUserProfile(ctx, targetUserId) {
  const profile = await getProfile(targetUserId);
  if (!profile) { await ctx.reply('⚠️ Profile not found.'); return; }
  
  const stats = await require('../utils/helpers').getStats(targetUserId);
  const vip = await getActiveVip(targetUserId);
  
  const card = messages.profileCard(profile, stats, vip);
  const kb = require('../utils/keyboards').profileKeyboard(false);
  
  if (profile.photo_file_id) {
    try {
      await ctx.replyWithPhoto(profile.photo_file_id, { caption: card, parse_mode: 'Markdown', ...kb });
      return;
    } catch {}
  }
  
  await ctx.reply(card, { parse_mode: 'Markdown', ...kb });
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 🌍 EXPLORE
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
async function showExplore(ctx) {
  await safeEditOrReply(ctx,
    `🌍 *Explore Users*\n\n_Discover people from around the world!_`,
    { parse_mode: 'Markdown', ...exploreKeyboard() }
  );
}

async function exploreUsers(ctx, filter) {
  const userId = ctx.from.id;
  await safeCbAnswer(ctx, '🔍 Loading...');
  
  let whereClause = `WHERE p.is_profile_complete = TRUE AND p.user_id != ${userId}`;
  
  if (filter === 'vip') whereClause += ` AND v.vip_level IS NOT NULL`;
  if (filter === 'verified') whereClause += ` AND p.is_verified = TRUE`;
  if (filter === 'online') whereClause += ` AND u.last_active > NOW() - INTERVAL '5 minutes'`;
  if (filter === 'trending') {
    // trending = high popularity
  }
  
  const res = await query(`
    SELECT p.*, u.last_active, us.popularity_score, v.vip_level
    FROM profiles p
    JOIN users u ON u.id = p.user_id
    LEFT JOIN user_stats us ON us.user_id = p.user_id
    LEFT JOIN vip_subscriptions v ON v.user_id = p.user_id AND v.is_active = TRUE
    ${whereClause}
    ORDER BY ${filter === 'trending' ? 'us.popularity_score DESC' : 'RANDOM()'}
    LIMIT 5
  `);
  
  if (res.rows.length === 0) {
    await ctx.reply('😔 No users found with this filter.', backToMainKeyboard());
    return;
  }
  
  for (const profile of res.rows) {
    const card = messages.profileCard(profile, { popularity_score: profile.popularity_score }, profile.vip_level ? { vip_level: profile.vip_level } : null);
    
    try {
      if (profile.photo_file_id) {
        await ctx.replyWithPhoto(profile.photo_file_id, { caption: card, parse_mode: 'Markdown', ...require('../utils/keyboards').profileKeyboard(false) });
      } else {
        await ctx.reply(card, { parse_mode: 'Markdown', ...require('../utils/keyboards').profileKeyboard(false) });
      }
    } catch {}
  }
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 📸 STORIES
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
async function showStoriesMenu(ctx) {
  await safeEditOrReply(ctx,
    `📸 *Stories*\n\n_Share moments that last 24 hours!_`,
    { parse_mode: 'Markdown', ...storiesKeyboard() }
  );
}

async function postStory(ctx) {
  await safeCbAnswer(ctx);
  await setSession(ctx.from.id, { state: 'posting_story' });
  await ctx.reply(`📸 *Post a Story*\n\nSend a photo, video, or voice message!\n_Stories expire after 24 hours._`, { parse_mode: 'Markdown' });
}

async function viewStories(ctx) {
  const userId = ctx.from.id;
  await safeCbAnswer(ctx);
  
  const res = await query(`
    SELECT s.*, p.display_name, p.photo_file_id
    FROM stories s
    JOIN profiles p ON p.user_id = s.user_id
    WHERE s.expires_at > NOW() AND s.user_id != $1
    ORDER BY s.created_at DESC LIMIT 5
  `, [userId]);
  
  if (res.rows.length === 0) {
    await ctx.reply('😔 No stories right now. Check back later!');
    return;
  }
  
  for (const story of res.rows) {
    const caption = `📸 *${story.display_name || 'Anonymous'}*\n${story.caption || ''}\n_${new Date(story.created_at).toLocaleTimeString()}_`;
    
    try {
      if (story.story_type === 'photo' && story.file_id) {
        await ctx.replyWithPhoto(story.file_id, {
          caption,
          parse_mode: 'Markdown',
          ...Markup.inlineKeyboard([
            [Markup.button.callback('❤️ React', `story:react:${story.id}:heart`)],
          ])
        });
      } else {
        await ctx.reply(caption, { parse_mode: 'Markdown' });
      }
      
      // Increment view count
      await query(`UPDATE stories SET views = views + 1 WHERE id = $1`, [story.id]);
    } catch {}
  }
}

async function handleStoryUpload(ctx) {
  const userId = ctx.from.id;
  const session = await getSession(userId);
  
  if (session?.state !== 'posting_story') return false;
  
  const msg = ctx.message;
  let fileId = null, storyType = 'text';
  let caption = msg.caption || msg.text || '';
  
  if (msg.photo) { fileId = msg.photo[msg.photo.length - 1].file_id; storyType = 'photo'; }
  else if (msg.video) { fileId = msg.video.file_id; storyType = 'video'; }
  else if (msg.voice) { fileId = msg.voice.file_id; storyType = 'voice'; }
  else if (!msg.text) return false;
  
  await query(`
    INSERT INTO stories (user_id, story_type, file_id, caption)
    VALUES ($1, $2, $3, $4)
  `, [userId, storyType, fileId, caption]);
  
  await setSession(userId, { state: 'idle' });
  await addCoins(userId, 5, 'Story posted', 'earn');
  
  await ctx.reply(`✅ *Story posted!*\n\nIt'll be visible for 24 hours. 🌟\n🪙 +5 Coins earned!`, { parse_mode: 'Markdown' });
  await updateStats(userId, 'profile_views', 0);
  
  return true;
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 🧠 AI ASSISTANT
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
async function showAiAssistant(ctx) {
  await safeEditOrReply(ctx,
    `🧠 *AI Assistant*\n\n_Your personal AI companion for better connections!_\n\n` +
    `Powered by Velora Intelligence Engine ✨`,
    { parse_mode: 'Markdown', ...aiAssistantKeyboard() }
  );
}

async function aiPickupLine(ctx) {
  await safeCbAnswer(ctx, '💌 Generating...');
  const line = randomElement(AI_PICKUP_LINES);
  await ctx.reply(messages.aiPickupLine(line), { parse_mode: 'Markdown' });
  await addCoins(ctx.from.id, 2, 'AI feature used', 'earn');
}

async function aiIcebreaker(ctx) {
  await safeCbAnswer(ctx, '🧊 Generating...');
  const line = randomElement(AI_ICEBREAKERS);
  await ctx.reply(`🧊 *Icebreaker*\n\n"${line}"\n\n_Powered by Velora AI_ 🧠`, { parse_mode: 'Markdown' });
}

async function aiChatStarter(ctx) {
  await safeCbAnswer(ctx, '💬 Generating...');
  const starters = [
    "Hey! I just joined this platform — what do you usually like talking about? 😊",
    "Random question: if you could live anywhere in the world for a year, where? 🌍",
    "What's one thing that made you smile today? ☀️",
    "Hot take: pineapple on pizza — yes or absolutely not? 🍕",
    "What's a skill you've always wanted to learn? 🎯",
  ];
  const starter = randomElement(starters);
  await ctx.reply(`💬 *Chat Starter*\n\n"${starter}"\n\n_Powered by Velora AI_ 🧠`, { parse_mode: 'Markdown' });
}

async function aiFlirtAssistant(ctx) {
  await safeCbAnswer(ctx, '💕 Generating...');
  const flirts = [
    "You know, chatting with you feels like finding the last piece of a puzzle I didn't know was missing. 💭",
    "Every message from you makes my notifications worth checking. ✨",
    "I think the universe has good taste — putting us in the same chat. 🌌",
    "Talking to you is honestly the best part of being online. 💕",
    "Are you always this interesting, or am I just lucky today? 😄",
  ];
  await ctx.reply(`💕 *Flirt Line*\n\n"${randomElement(flirts)}"\n\n_Powered by Velora AI_ 🧠`, { parse_mode: 'Markdown' });
}

async function aiMoodAnalysis(ctx) {
  await safeCbAnswer(ctx);
  const moods = ['Happy 😊', 'Romantic 💕', 'Chill 😎', 'Excited 🎉', 'Thoughtful 🤔'];
  const mood = randomElement(moods);
  await ctx.reply(`😊 *Mood Analysis*\n\n_Based on your activity, you seem..._\n\n✨ *${mood}*\n\n_Keep spreading good vibes!_ 🌟`, { parse_mode: 'Markdown' });
}

async function aiDateIdeas(ctx) {
  await safeCbAnswer(ctx);
  const ideas = [
    "☕ Virtual coffee date — both get your favorite drink and chat!",
    "🎬 Watch the same movie simultaneously and comment in real-time",
    "🎮 Play an online game together",
    "📚 Book club for two — read the same book and discuss",
    "🌍 Virtual travel — explore a city together on Google Maps",
    "🍳 Cook the same recipe and share results",
    "🎵 Create collaborative playlists and share music stories",
  ];
  
  let text = `💡 *AI Date Ideas*\n\n${DIVIDER}\n`;
  ideas.slice(0, 4).forEach(idea => { text += `\n• ${idea}`; });
  text += `\n\n${DIVIDER}\n_These ideas work even from a distance!_ 💕`;
  
  await ctx.reply(text, { parse_mode: 'Markdown' });
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 🎮 FUN ZONE
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
async function showFunZone(ctx) {
  await safeEditOrReply(ctx,
    `🎮 *Fun Zone*\n\n_Play games, earn rewards, have fun!_`,
    { parse_mode: 'Markdown', ...funZoneKeyboard() }
  );
}

async function playTruthOrDare(ctx) {
  await safeCbAnswer(ctx, '🎲 Rolling...');
  await ctx.reply(
    `🎲 *Truth or Dare*\n\nChoose:`,
    {
      ...Markup.inlineKeyboard([
        [
          Markup.button.callback('😇 Truth', 'game:truth'),
          Markup.button.callback('😈 Dare', 'game:dare'),
        ],
        [Markup.button.callback('🔙 Fun Zone', 'menu:funzone')],
      ])
    }
  );
}

async function handleGameAction(ctx, action) {
  await safeCbAnswer(ctx);
  
  if (action === 'truth') {
    const q = randomElement(TRUTH_QUESTIONS);
    await ctx.reply(`😇 *TRUTH*\n\n"${q}"\n\n_Share your honest answer! 🙏_`, { parse_mode: 'Markdown' });
  } else if (action === 'dare') {
    const d = randomElement(DARE_CHALLENGES);
    await ctx.reply(`😈 *DARE*\n\n"${d}"\n\n_Complete the dare! 🎯_`, { parse_mode: 'Markdown' });
  } else if (action === 'nhie') {
    const s = randomElement(NHIE_STATEMENTS);
    await ctx.reply(`🙅 *Never Have I Ever*\n\n"${s}"\n\n_Have you? React!_ 😄`, { parse_mode: 'Markdown' });
  } else if (action === 'spin_bottle') {
    const outcomes = ['❤️ Truth!', '💋 Dare!', '🌟 Super Dare!', '😂 Pass!', '🎁 Gift!'];
    const result = randomElement(outcomes);
    await ctx.reply(`🍾 *Spin the Bottle*\n\nSpinning...\n\n🎯 Result: *${result}*`, { parse_mode: 'Markdown' });
  } else if (action === 'quiz') {
    await startQuiz(ctx);
  } else if (action === 'emoji') {
    const emojis = ['😊🌍❤️', '🎵🎮📚', '🚗✈️🌟', '🔥💎👑', '🎭🎪🎠'];
    const challenge = randomElement(emojis);
    await ctx.reply(`😸 *Emoji Challenge*\n\n_What does this mean?_\n\n${challenge}\n\n_Reply with your interpretation!_ 😄`, { parse_mode: 'Markdown' });
  }
  
  await addCoins(ctx.from.id, 3, 'Game played', 'earn');
}

async function startQuiz(ctx) {
  const q = randomElement(QUIZ_QUESTIONS);
  const shuffled = [...q.options].sort(() => Math.random() - 0.5);
  
  await ctx.reply(
    `❓ *Quiz Battle*\n\n"${q.q}"`,
    {
      parse_mode: 'Markdown',
      ...Markup.inlineKeyboard(
        shuffled.map(opt => [Markup.button.callback(opt, `quiz:answer:${opt}:${q.a}`)])
      )
    }
  );
}

async function handleQuizAnswer(ctx, userAnswer, correctAnswer) {
  const correct = userAnswer === correctAnswer;
  await safeCbAnswer(ctx, correct ? '✅ Correct!' : '❌ Wrong!', true);
  
  if (correct) {
    await addCoins(ctx.from.id, 10, 'Quiz correct answer', 'earn');
    await ctx.reply(`✅ *Correct!* 🎉\n\n🪙 +10 Coins earned!\n\nAnswer: *${correctAnswer}*`, { parse_mode: 'Markdown' });
  } else {
    await ctx.reply(`❌ *Wrong!*\n\nCorrect answer: *${correctAnswer}*\n\n_Better luck next time!_ 😄`, { parse_mode: 'Markdown' });
  }
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 🏆 LEADERBOARD
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
async function showLeaderboard(ctx, type = 'popular', period = 'alltime') {
  await safeCbAnswer(ctx, '🏆 Loading...');
  
  const typeNames = { chatters: '💬 Top Chatters', gifters: '🎁 Top Gifters', popular: '⭐ Most Popular', referrers: '👥 Top Referrers' };
  const data = await getLeaderboardData(type, period);
  
  let text = `🏆 *${typeNames[type] || 'Leaderboard'}*\n\n${DIVIDER}\n`;
  
  if (data.length === 0) {
    text += '_No data yet. Be the first!_';
  } else {
    data.forEach((row, i) => {
      const medal = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `${i + 1}.`;
      const vipBadge = row.vip_level ? `[${row.vip_level.toUpperCase()}]` : '';
      const verified = row.is_verified ? '✅' : '';
      const score = row.score?.toLocaleString() || '0';
      const name = row.display_name || 'Anonymous';
      text += `${medal} *${name}* ${verified}${vipBadge} — ${score}\n`;
    });
  }
  
  text += `\n${DIVIDER}`;
  
  await safeEditOrReply(ctx, text, { parse_mode: 'Markdown', ...leaderboardKeyboard() });
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 📊 STATS
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
async function showStats(ctx) {
  const userId = ctx.from.id;
  const { stats, profile } = await getUserFull(userId);
  
  await safeEditOrReply(ctx,
    messages.statsCard(stats || {}, profile || {}),
    { parse_mode: 'Markdown', ...backToMainKeyboard() }
  );
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 🏅 ACHIEVEMENTS
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
async function showAchievements(ctx) {
  const userId = ctx.from.id;
  
  const res = await query(`
    SELECT a.*, ua.is_completed, ua.progress, ua.completed_at
    FROM achievements a
    LEFT JOIN user_achievements ua ON ua.achievement_id = a.id AND ua.user_id = $1
    ORDER BY a.category, ua.is_completed NULLS LAST
  `, [userId]);
  
  const completed = res.rows.filter(a => a.is_completed);
  const inProgress = res.rows.filter(a => !a.is_completed);
  
  let text = `🏅 *Achievements*\n\n${DIVIDER}\n`;
  text += `✅ Completed: ${completed.length}/${res.rows.length}\n\n`;
  
  if (completed.length > 0) {
    text += `*Completed:*\n`;
    completed.slice(0, 5).forEach(a => {
      text += `${a.emoji} *${a.name}* ✅\n`;
    });
    text += '\n';
  }
  
  if (inProgress.length > 0) {
    text += `*In Progress:*\n`;
    inProgress.slice(0, 5).forEach(a => {
      const progress = a.progress || 0;
      const percent = Math.min(100, Math.round((progress / a.required_value) * 100));
      text += `${a.emoji} ${a.name} — ${percent}%\n`;
    });
  }
  
  text += `\n${DIVIDER}`;
  
  await safeEditOrReply(ctx, text, { parse_mode: 'Markdown', ...backToMainKeyboard() });
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 📆 EVENTS
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
async function showEvents(ctx) {
  const res = await query(`
    SELECT * FROM events WHERE is_active = TRUE AND ends_at > NOW()
    ORDER BY ends_at ASC LIMIT 5
  `);
  
  if (res.rows.length === 0) {
    await safeEditOrReply(ctx,
      `📆 *Events*\n\n_No active events right now._\n\n🔔 Stay tuned for upcoming events!`,
      { parse_mode: 'Markdown', ...eventsKeyboard() }
    );
    return;
  }
  
  let text = `📆 *Active Events*\n\n${DIVIDER}\n\n`;
  for (const event of res.rows) {
    text += messages.eventCard(event) + '\n\n';
  }
  text += DIVIDER;
  
  await safeEditOrReply(ctx, text, { parse_mode: 'Markdown', ...eventsKeyboard() });
}

async function joinEvent(ctx, eventId) {
  const userId = ctx.from.id;
  await safeCbAnswer(ctx, '🎉 Joining...');
  
  await query(`
    INSERT INTO event_participants (event_id, user_id) VALUES ($1, $2) ON CONFLICT DO NOTHING
  `, [eventId, userId]);
  
  await ctx.reply(`🎉 *Joined the event!*\n\nGood luck! 🏆`, { parse_mode: 'Markdown' });
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 🛡 SAFETY
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
async function showSafety(ctx) {
  await safeEditOrReply(ctx,
    `🛡️ *Safety Center*\n\n_Your safety is our priority!_\n\n` +
    `🔒 All chats are anonymous\n` +
    `🚫 Zero tolerance for harassment\n` +
    `🤖 AI moderation active 24/7\n` +
    `⚡ Instant bans for violations`,
    { parse_mode: 'Markdown', ...safetyKeyboard() }
  );
}

async function showSafetyTips(ctx) {
  await safeCbAnswer(ctx);
  await ctx.reply(
    `📋 *Safety Tips*\n\n${DIVIDER}\n\n` +
    `✅ Never share personal info (phone, address, social media)\n` +
    `✅ Report suspicious behavior immediately\n` +
    `✅ Trust your instincts — disconnect anytime\n` +
    `✅ Don't click unknown links\n` +
    `✅ Verify before sharing photos\n` +
    `✅ Use the block feature freely\n\n` +
    `${DIVIDER}\n_Stay safe. Have fun!_ 🌟`,
    { parse_mode: 'Markdown' }
  );
}

async function handleReport(ctx, reportedId, reason) {
  const userId = ctx.from.id;
  await safeCbAnswer(ctx, '✅ Report submitted');
  
  await query(`
    INSERT INTO reports (reporter_id, reported_id, reason) VALUES ($1, $2, $3)
  `, [userId, reportedId, reason]);
  
  await ctx.reply(messages.reportSent(), { parse_mode: 'Markdown' });
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 👥 SOCIAL HUB
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
async function showSocialHub(ctx) {
  await safeEditOrReply(ctx,
    `❤️ *Social Hub*\n\n_Build your Velora social network!_`,
    { parse_mode: 'Markdown', ...socialHubKeyboard() }
  );
}

async function showFriends(ctx) {
  const userId = ctx.from.id;
  await safeCbAnswer(ctx);
  
  const res = await query(`
    SELECT p.display_name, p.gender, p.country, f.status, f.created_at
    FROM friends f
    JOIN profiles p ON p.user_id = f.friend_id
    WHERE f.user_id = $1 AND f.status = 'accepted'
    ORDER BY f.created_at DESC LIMIT 10
  `, [userId]);
  
  let text = `👥 *My Friends*\n\n${DIVIDER}\n`;
  
  if (res.rows.length === 0) {
    text += '_No friends yet. Start chatting to make friends!_\n';
  } else {
    res.rows.forEach((f, i) => {
      text += `${i + 1}. ${f.display_name || 'Anonymous'} • ${f.country || '?'}\n`;
    });
  }
  
  text += DIVIDER;
  await safeEditOrReply(ctx, text, { parse_mode: 'Markdown', ...socialHubKeyboard() });
}

async function showFollowers(ctx) {
  const userId = ctx.from.id;
  await safeCbAnswer(ctx);
  
  const res = await query(`
    SELECT p.display_name, p.country
    FROM followers f
    JOIN profiles p ON p.user_id = f.follower_id
    WHERE f.following_id = $1
    ORDER BY f.created_at DESC LIMIT 10
  `, [userId]);
  
  let text = `👣 *Followers*\n\n${DIVIDER}\n`;
  text += res.rows.length === 0
    ? '_No followers yet. Post stories and be active!_\n'
    : res.rows.map((f, i) => `${i + 1}. ${f.display_name || 'Anonymous'} • ${f.country || '?'}`).join('\n') + '\n';
  text += DIVIDER;
  
  await safeEditOrReply(ctx, text, { parse_mode: 'Markdown', ...socialHubKeyboard() });
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// ⚙ SETTINGS
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
async function showSettings(ctx) {
  await safeEditOrReply(ctx,
    `⚙️ *Settings*\n\n_Customize your Velora experience!_`,
    { parse_mode: 'Markdown', ...settingsKeyboard() }
  );
}

async function showPrivacySettings(ctx) {
  await safeCbAnswer(ctx);
  await ctx.reply(
    `🔐 *Privacy Settings*\n\n${DIVIDER}\n\n` +
    `🛡️ *Current Settings:*\n` +
    `• Anonymous identity: ✅ ON\n` +
    `• Hidden phone number: ✅ ON\n` +
    `• Hidden username: ✅ ON\n` +
    `• Incognito mode: ❌ OFF\n\n` +
    `💎 _Incognito mode requires VIP Gold+_\n${DIVIDER}`,
    { parse_mode: 'Markdown' }
  );
}

async function showBlockList(ctx) {
  const userId = ctx.from.id;
  await safeCbAnswer(ctx);
  
  const res = await query(`
    SELECT p.display_name FROM blocked_users bu
    JOIN profiles p ON p.user_id = bu.blocked_id WHERE bu.user_id = $1
  `, [userId]);
  
  let text = `🚫 *Block List*\n\n${DIVIDER}\n`;
  text += res.rows.length === 0
    ? '_No blocked users._\n'
    : res.rows.map((u, i) => `${i + 1}. ${u.display_name || 'Anonymous'}`).join('\n') + '\n';
  text += DIVIDER;
  
  await ctx.reply(text, { parse_mode: 'Markdown' });
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 📞 SUPPORT
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
async function showSupport(ctx) {
  await safeEditOrReply(ctx,
    `📞 *Support Center*\n\n_We're here to help 24/7!_`,
    { parse_mode: 'Markdown', ...supportKeyboard() }
  );
}

async function showFAQ(ctx) {
  await safeCbAnswer(ctx);
  
  let text = `❓ *Frequently Asked Questions*\n\n${DIVIDER}\n`;
  FAQ_ITEMS.forEach((item, i) => {
    text += `\n*Q${i + 1}: ${item.q}*\n${item.a}\n`;
  });
  text += `\n${DIVIDER}\n_Still have questions? Contact @VeloraSupport_`;
  
  await safeEditOrReply(ctx, text, { parse_mode: 'Markdown', ...backToMainKeyboard() });
}

async function showChatHistory(ctx) {
  const userId = ctx.from.id;
  await safeCbAnswer(ctx);
  
  const res = await query(`
    SELECT sc.partner_nickname, sc.message_count, sc.saved_at
    FROM saved_chats sc WHERE sc.user_id = $1
    ORDER BY sc.saved_at DESC LIMIT 10
  `, [userId]);
  
  let text = `📜 *Chat History*\n\n${DIVIDER}\n`;
  text += res.rows.length === 0
    ? '_No saved chats. Use 📌 Save Chat during conversations!_\n'
    : res.rows.map((c, i) => `${i + 1}. Anonymous Chat • ${c.message_count || 0} msgs • ${new Date(c.saved_at).toLocaleDateString()}`).join('\n') + '\n';
  text += DIVIDER;
  
  await safeEditOrReply(ctx, text, { parse_mode: 'Markdown', ...backToMainKeyboard() });
}

async function showVoiceRooms(ctx) {
  let text = `🎤 *Voice Rooms*\n\n${DIVIDER}\n\n_Note: Voice rooms use Telegram's group voice feature_\n\n`;
  
  for (const [id, room] of Object.entries(VOICE_ROOMS)) {
    text += `${room.emoji} *${room.name}*\n_${room.desc}_\n\n`;
  }
  
  text += `${DIVIDER}\n_Create your own room or join an existing one!_`;
  
  await safeEditOrReply(ctx, text, { parse_mode: 'Markdown', ...voiceRoomsKeyboard() });
}

async function showLiveStreams(ctx) {
  const res = await query(`
    SELECT ls.*, p.display_name FROM live_streams ls
    JOIN profiles p ON p.user_id = ls.host_id
    WHERE ls.is_live = TRUE ORDER BY ls.viewer_count DESC LIMIT 5
  `);
  
  let text = `📹 *Live Streams*\n\n${DIVIDER}\n\n`;
  
  if (res.rows.length === 0) {
    text += `_No active streams right now._\n\n📹 *Be the first to go live!*\n`;
  } else {
    res.rows.forEach((stream, i) => {
      text += `${i + 1}. 🔴 ${stream.display_name || 'Anonymous'}\n   👥 ${stream.viewer_count} viewers\n\n`;
    });
  }
  
  text += DIVIDER;
  
  await safeEditOrReply(ctx, text, {
    parse_mode: 'Markdown',
    ...Markup.inlineKeyboard([
      [Markup.button.callback('📹 Go Live', 'live:start'), Markup.button.callback('👀 Watch Live', 'live:browse')],
      [Markup.button.callback('🔙 Main Menu', 'menu:main')],
    ])
  });
}

module.exports = {
  showRoomsMenu, joinRoom, leaveRoom, handleRoomMessage,
  showGiftMenu, sendGift,
  showRewards, claimDaily, showWalletHistory, showReferralLink,
  showVipMenu, handleVipPurchase, showVipCompare,
  showShop, showCoinShop, showGemShop, showBoostShop, showThemeShop,
  showDatingHub, browseDating, handleDatingAction, showUserProfile,
  showExplore, exploreUsers,
  showStoriesMenu, postStory, viewStories, handleStoryUpload,
  showAiAssistant, aiPickupLine, aiIcebreaker, aiChatStarter, aiFlirtAssistant, aiMoodAnalysis, aiDateIdeas,
  showFunZone, playTruthOrDare, handleGameAction, startQuiz, handleQuizAnswer,
  showLeaderboard, showStats, showAchievements,
  showEvents, joinEvent,
  showSafety, showSafetyTips, handleReport,
  showSocialHub, showFriends, showFollowers,
  showSettings, showPrivacySettings, showBlockList,
  showSupport, showFAQ, showChatHistory,
  showVoiceRooms, showLiveStreams,
};
