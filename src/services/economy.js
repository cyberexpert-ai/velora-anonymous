'use strict';
const { query } = require('../database/db');
const { addCoins, addGems, getWallet } = require('../utils/helpers');
const config = require('../config/config');

async function claimDailyBonus(userId) {
  const wallet = await getWallet(userId);
  const today = new Date().toISOString().split('T')[0];
  
  if (wallet.last_daily_bonus === today) {
    return { success: false, reason: 'already_claimed' };
  }
  
  // Calculate streak
  const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
  const streak = wallet.last_daily_bonus === yesterday
    ? (wallet.daily_streak || 0) + 1
    : 1;
  
  // Bonus amounts scale with streak
  let bonusCoins = config.economy.dailyBonusCoins;
  let bonusGems = config.economy.dailyBonusGems;
  
  if (streak >= 30) { bonusCoins *= 5; bonusGems *= 5; }
  else if (streak >= 14) { bonusCoins *= 3; bonusGems *= 3; }
  else if (streak >= 7)  { bonusCoins *= 2; bonusGems *= 2; }
  
  // Update wallet
  await query(`
    UPDATE wallets SET
      coins = coins + $2,
      gems = gems + $3,
      total_earned_coins = total_earned_coins + $2,
      last_daily_bonus = $4,
      daily_streak = $5,
      updated_at = NOW()
    WHERE user_id = $1
  `, [userId, bonusCoins, bonusGems, today, streak]);
  
  // Log transaction
  await query(`
    INSERT INTO transactions (user_id, type, currency, amount, description)
    VALUES ($1, 'earn', 'coins', $2, $3)
  `, [userId, bonusCoins, `Daily bonus — Day ${streak}`]);
  
  return { success: true, coins: bonusCoins, gems: bonusGems, streak };
}

async function processGiftSend(fromId, toId, giftType) {
  const { GIFTS } = require('../utils/constants');
  const gift = GIFTS[giftType];
  if (!gift) return { success: false, reason: 'invalid_gift' };
  
  const wallet = await getWallet(fromId);
  if (wallet.coins < gift.cost) {
    return { success: false, reason: 'insufficient_coins', needed: gift.cost, have: wallet.coins };
  }
  
  // Deduct coins from sender
  await addCoins(fromId, -gift.cost, `Gift: ${gift.name}`, 'spend');
  
  // Credit gems to receiver (if applicable)
  if (gift.gems > 0) await addGems(toId, gift.gems, `Received ${gift.name} gift`);
  
  // Add popularity score
  await query(`UPDATE user_stats SET popularity_score = popularity_score + ${gift.cost} WHERE user_id = $1`, [toId]);
  await query(`UPDATE user_stats SET total_gifts_sent = total_gifts_sent + 1 WHERE user_id = $1`, [fromId]);
  await query(`UPDATE user_stats SET total_gifts_received = total_gifts_received + 1 WHERE user_id = $1`, [toId]);
  
  // Record gift
  await query(`
    INSERT INTO gifts_sent (from_user_id, to_user_id, gift_type, coins_cost)
    VALUES ($1, $2, $3, $4)
  `, [fromId, toId, giftType, gift.cost]);
  
  return { success: true, gift };
}

async function processVipPurchase(userId, level, paymentMethod = 'upi') {
  const { VIP_LEVELS } = require('../utils/constants');
  const vipConfig = VIP_LEVELS[level];
  if (!vipConfig) return { success: false, reason: 'invalid_level' };
  
  const expiresAt = new Date(Date.now() + vipConfig.days * 86400000);
  
  // Deactivate existing VIP
  await query(`UPDATE vip_subscriptions SET is_active = FALSE WHERE user_id = $1`, [userId]);
  
  // Create new subscription
  await query(`
    INSERT INTO vip_subscriptions (user_id, vip_level, expires_at, payment_method, amount_paid)
    VALUES ($1, $2, $3, $4, $5)
  `, [userId, level, expiresAt, paymentMethod, vipConfig.price]);
  
  // Give bonus gems
  const bonusGems = { silver: 10, gold: 30, royal: 75, supreme: 200 }[level] || 0;
  if (bonusGems) await addGems(userId, bonusGems, `VIP ${level} bonus`);
  
  // Update popularity score
  await query(`UPDATE user_stats SET popularity_score = popularity_score + 500 WHERE user_id = $1`, [userId]);
  
  return { success: true, level, expiresAt, bonusGems };
}

async function processCoinPurchase(userId, packageId) {
  const { COIN_PACKAGES } = require('../utils/constants');
  const pkg = COIN_PACKAGES.find(p => p.id === packageId);
  if (!pkg) return { success: false };
  
  const total = pkg.coins + pkg.bonus;
  await addCoins(userId, total, `Purchased ${pkg.coins} coins${pkg.bonus ? ` (+${pkg.bonus} bonus)` : ''}`, 'earn');
  
  return { success: true, coins: total, paid: pkg.price };
}

async function getLeaderboardData(type, period = 'alltime', limit = 10) {
  let orderField, joinClause = '', whereClause = '';
  
  const periodFilter = period === 'weekly'
    ? `AND t.created_at > NOW() - INTERVAL '7 days'`
    : period === 'monthly'
    ? `AND t.created_at > NOW() - INTERVAL '30 days'`
    : '';
  
  switch (type) {
    case 'chatters':
      return (await query(`
        SELECT u.id, p.display_name, p.gender, p.country, us.total_messages as score,
               v.vip_level, p.is_verified
        FROM user_stats us
        JOIN users u ON u.id = us.user_id
        LEFT JOIN profiles p ON p.user_id = u.id
        LEFT JOIN vip_subscriptions v ON v.user_id = u.id AND v.is_active = TRUE
        WHERE p.is_profile_complete = TRUE
        ORDER BY us.total_messages DESC LIMIT $1
      `, [limit])).rows;
      
    case 'gifters':
      return (await query(`
        SELECT u.id, p.display_name, p.gender, p.country, us.total_gifts_sent as score,
               v.vip_level, p.is_verified
        FROM user_stats us
        JOIN users u ON u.id = us.user_id
        LEFT JOIN profiles p ON p.user_id = u.id
        LEFT JOIN vip_subscriptions v ON v.user_id = u.id AND v.is_active = TRUE
        WHERE p.is_profile_complete = TRUE
        ORDER BY us.total_gifts_sent DESC LIMIT $1
      `, [limit])).rows;
      
    case 'popular':
      return (await query(`
        SELECT u.id, p.display_name, p.gender, p.country, us.popularity_score as score,
               v.vip_level, p.is_verified
        FROM user_stats us
        JOIN users u ON u.id = us.user_id
        LEFT JOIN profiles p ON p.user_id = u.id
        LEFT JOIN vip_subscriptions v ON v.user_id = u.id AND v.is_active = TRUE
        WHERE p.is_profile_complete = TRUE
        ORDER BY us.popularity_score DESC LIMIT $1
      `, [limit])).rows;
      
    case 'referrers':
      return (await query(`
        SELECT u.id, p.display_name, p.gender, p.country, us.total_referrals as score,
               v.vip_level, p.is_verified
        FROM user_stats us
        JOIN users u ON u.id = us.user_id
        LEFT JOIN profiles p ON p.user_id = u.id
        LEFT JOIN vip_subscriptions v ON v.user_id = u.id AND v.is_active = TRUE
        WHERE p.is_profile_complete = TRUE
        ORDER BY us.total_referrals DESC LIMIT $1
      `, [limit])).rows;
      
    default:
      return [];
  }
}

async function processReferral(referrerId, referredId) {
  // Check not already referred
  const existing = await query(
    `SELECT id FROM referrals WHERE referred_id = $1`, [referredId]
  );
  if (existing.rows.length > 0) return false;
  
  // Record referral
  await query(`
    INSERT INTO referrals (referrer_id, referred_id, reward_given)
    VALUES ($1, $2, TRUE)
  `, [referrerId, referredId]);
  
  // Reward referrer
  const { economy } = require('../config/config');
  await addCoins(referrerId, economy.referralCoins, `Referral reward — User joined`, 'earn');
  await query(`UPDATE user_stats SET total_referrals = total_referrals + 1 WHERE user_id = $1`, [referrerId]);
  
  // Bonus for new user
  await addCoins(referredId, 25, 'Welcome bonus — Joined via referral', 'earn');
  
  return true;
}

module.exports = {
  claimDailyBonus,
  processGiftSend,
  processVipPurchase,
  processCoinPurchase,
  getLeaderboardData,
  processReferral,
};
