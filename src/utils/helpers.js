'use strict';
const { query } = require('../database/db');

async function getSession(userId) {
  const res = await query(`SELECT * FROM user_sessions WHERE user_id = $1`, [userId]);
  return res.rows[0] || {};
}

async function setSession(userId, data) {
  const keys = Object.keys(data);
  if (keys.length === 0) return;
  
  const setClause = keys.map((k, i) => `${k} = $${i + 2}`).join(', ');
  const values = [userId, ...keys.map(k => data[k])];
  
  await query(`
    UPDATE user_sessions SET ${setClause}, updated_at = NOW() WHERE user_id = $1
  `, values);
}

async function clearSession(userId) {
  await query(`
    UPDATE user_sessions SET state = 'idle', state_data = '{}', matched_with = NULL,
    current_room = NULL, match_id = NULL, updated_at = NOW() WHERE user_id = $1
  `, [userId]);
}

async function getProfile(userId) {
  const res = await query(`SELECT * FROM profiles WHERE user_id = $1`, [userId]);
  return res.rows[0] || null;
}

async function getWallet(userId) {
  const res = await query(`SELECT * FROM wallets WHERE user_id = $1`, [userId]);
  return res.rows[0] || { coins: 0, gems: 0, vip_tokens: 0, daily_streak: 0 };
}

async function getStats(userId) {
  const res = await query(`SELECT * FROM user_stats WHERE user_id = $1`, [userId]);
  return res.rows[0] || {};
}

async function getActiveVip(userId) {
  const res = await query(`
    SELECT * FROM vip_subscriptions 
    WHERE user_id = $1 AND is_active = TRUE AND expires_at > NOW()
    ORDER BY expires_at DESC LIMIT 1
  `, [userId]);
  return res.rows[0] || null;
}

async function isAdmin(userId) {
  const config = require('../config/config');
  return config.bot.adminIds.includes(parseInt(userId));
}

async function getUserFull(userId) {
  const [profile, wallet, stats, vip, session] = await Promise.all([
    getProfile(userId),
    getWallet(userId),
    getStats(userId),
    getActiveVip(userId),
    getSession(userId),
  ]);
  return { profile, wallet, stats, vip, session };
}

async function safeReply(ctx, text, extra = {}) {
  try {
    return await ctx.reply(text, { parse_mode: 'Markdown', ...extra });
  } catch (err) {
    try {
      return await ctx.reply(text.replace(/[*_`[\]]/g, ''), extra);
    } catch {}
  }
}

async function safeEditOrReply(ctx, text, extra = {}) {
  try {
    return await ctx.editMessageText(text, { parse_mode: 'Markdown', ...extra });
  } catch {
    return safeReply(ctx, text, extra);
  }
}

async function safeCbAnswer(ctx, text = '', alert = false) {
  try {
    await ctx.answerCbQuery(text, { show_alert: alert });
  } catch {}
}

function formatDuration(minutes) {
  if (!minutes) return '0m';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

function randomElement(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function truncate(str, max = 100) {
  if (!str) return '';
  return str.length > max ? str.substring(0, max) + '...' : str;
}

function formatNumber(n) {
  if (!n) return '0';
  if (n >= 1000000) return (n / 1000000).toFixed(1) + 'M';
  if (n >= 1000) return (n / 1000).toFixed(1) + 'K';
  return n.toString();
}

async function updateStats(userId, field, amount = 1) {
  await query(`
    UPDATE user_stats SET ${field} = COALESCE(${field}, 0) + $2, updated_at = NOW()
    WHERE user_id = $1
  `, [userId, amount]);
}

async function addCoins(userId, amount, description = '', type = 'earn') {
  await query(`
    UPDATE wallets SET coins = GREATEST(0, coins + $2),
    total_earned_coins = CASE WHEN $3 = 'earn' THEN total_earned_coins + $2 ELSE total_earned_coins END,
    total_spent_coins = CASE WHEN $3 = 'spend' THEN total_spent_coins + ABS($2) ELSE total_spent_coins END,
    updated_at = NOW()
    WHERE user_id = $1
  `, [userId, amount, type]);
  
  const wallet = await getWallet(userId);
  await query(`
    INSERT INTO transactions (user_id, type, currency, amount, balance_after, description)
    VALUES ($1, $2, 'coins', $3, $4, $5)
  `, [userId, type, amount, wallet.coins, description]);
}

async function addGems(userId, amount, description = '') {
  await query(`
    UPDATE wallets SET gems = GREATEST(0, gems + $2), updated_at = NOW()
    WHERE user_id = $1
  `, [userId, amount]);
}

async function checkAndUpdateAchievement(bot, userId, achievementId, newValue) {
  try {
    const achieveRes = await query(
      `SELECT * FROM achievements WHERE id = $1`, [achievementId]
    );
    if (!achieveRes.rows[0]) return;
    
    const achievement = achieveRes.rows[0];
    
    const userRes = await query(
      `SELECT * FROM user_achievements WHERE user_id = $1 AND achievement_id = $2`,
      [userId, achievementId]
    );
    
    if (userRes.rows[0]?.is_completed) return;
    
    if (!userRes.rows[0]) {
      await query(`
        INSERT INTO user_achievements (user_id, achievement_id, progress)
        VALUES ($1, $2, $3) ON CONFLICT DO NOTHING
      `, [userId, achievementId, newValue]);
    } else {
      await query(`
        UPDATE user_achievements SET progress = $3 WHERE user_id = $1 AND achievement_id = $2
      `, [userId, achievementId, newValue]);
    }
    
    if (newValue >= achievement.required_value) {
      await query(`
        UPDATE user_achievements SET is_completed = TRUE, completed_at = NOW()
        WHERE user_id = $1 AND achievement_id = $2
      `, [userId, achievementId]);
      
      // Give rewards
      if (achievement.reward_coins > 0) await addCoins(userId, achievement.reward_coins, `Achievement: ${achievement.name}`, 'earn');
      if (achievement.reward_gems > 0) await addGems(userId, achievement.reward_gems, `Achievement: ${achievement.name}`);
      
      // Update popularity score
      await query(`UPDATE user_stats SET popularity_score = popularity_score + 50 WHERE user_id = $1`, [userId]);
      
      // Notify user
      const { messages } = require('./messages');
      try {
        await bot.telegram.sendMessage(userId,
          messages.achievementUnlocked(achievement),
          { parse_mode: 'Markdown' }
        );
      } catch {}
    }
  } catch {}
}

module.exports = {
  getSession, setSession, clearSession,
  getProfile, getWallet, getStats, getActiveVip,
  isAdmin, getUserFull,
  safeReply, safeEditOrReply, safeCbAnswer,
  formatDuration, randomElement, truncate, formatNumber,
  updateStats, addCoins, addGems, checkAndUpdateAchievement,
};
