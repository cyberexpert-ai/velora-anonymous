'use strict';
const moment = require('moment');

const DIVIDER = '━━━━━━━━━━━━━━━━━━━━━';

const messages = {
  welcome: (name) => 
`🌌 *Welcome to Velora Anonymous${name ? `, ${name}` : ''}!*

_Anonymous Chat • Dating • AI Matchmaking_

💬 Meet new people instantly
👦👧 Smart gender matching  
❤️ Dating & friendships
🌍 Global anonymous conversations
💎 Elite membership perks
🧠 AI-powered features
🛡️ Secure & safe environment

${DIVIDER}
_Select an option below_ ↓`,

  profileCard: (p, stats, vip) => {
    const genderEmoji = p.gender === 'male' ? '👦' : p.gender === 'female' ? '👧' : '🧑';
    const vipBadge = vip ? `\n${getVipBadge(vip.vip_level)}` : '';
    return (
`${DIVIDER}
👤 *${p.display_name || 'Anonymous'}*${vipBadge}
${genderEmoji} ${capitalize(p.gender || 'Unknown')} • ${p.age || '?'} yrs
📍 ${p.city ? `${p.city}, ` : ''}${p.country || 'Unknown'}
❤️ ${p.relationship_status || 'Single'}
${p.interests?.length ? `🎯 ${p.interests.slice(0, 4).join(' • ')}` : ''}
${p.mood_status ? `💫 Mood: ${p.mood_status}` : ''}
${p.bio ? `\n📝 _${p.bio.substring(0, 120)}_` : ''}
${p.is_verified ? '\n✅ Verified Profile' : ''}
${stats ? `\n⭐ Popularity: ${stats.popularity_score || 0} • 👣 ${stats.followers_count || 0} Followers` : ''}
${DIVIDER}`
    );
  },

  matchFound: (partnerProfile) => {
    const genderEmoji = partnerProfile?.gender === 'male' ? '👦' : partnerProfile?.gender === 'female' ? '👧' : '🌈';
    return (
`✨ *Match Found!*

${genderEmoji} You've been connected with an anonymous user

${partnerProfile?.interests?.length 
  ? `🎯 Common interests may include: ${partnerProfile.interests.slice(0,2).join(', ')}` 
  : ''}
🛡️ Both identities are protected

💡 _Say hi and start the conversation!_

_Type a message to begin chatting..._`
    );
  },

  searching: (preferences) =>
`🔎 *Searching for your match...*

⚙️ Preferences applied
🧠 AI analyzing compatibility...
🌍 Scanning global users...
💫 Finding perfect connection...

⏳ _This may take a few moments_
_Press ❌ Cancel to stop searching_`,

  noMatch: () =>
`😔 *No match found*

We couldn't find a compatible user right now.

Try:
• 🌍 Broadening your preferences
• ⏰ Trying again in a few minutes
• 💎 Getting VIP for priority matching

_The platform has thousands of active users!_`,

  disconnected: (messageCount, duration) =>
`❌ *Chat ended*

📊 _Session Summary_
💬 Messages: ${messageCount || 0}
⏱️ Duration: ${duration || '—'}

💡 Rate your experience:
⭐ _Start a new match anytime!_`,

  walletInfo: (wallet, vip) =>
`💰 *My Wallet*

${DIVIDER}
🪙 Coins: *${(wallet.coins || 0).toLocaleString()}*
💎 Gems: *${wallet.gems || 0}*
🎫 VIP Tokens: *${wallet.vip_tokens || 0}*

${vip ? `👑 VIP Status: *${getVipBadge(vip.vip_level)}*\n⏳ Expires: ${moment(vip.expires_at).fromNow()}` : '💠 No active VIP'}

🔥 Daily Streak: *${wallet.daily_streak || 0} days*
📈 Total Earned: *${(wallet.total_earned_coins || 0).toLocaleString()} coins*
${DIVIDER}`,

  vipPlans: () =>
`💎 *VIP Membership*

Unlock premium features and elite status!

${DIVIDER}
💠 *Silver VIP* — ₹199/month
• Instant matching
• 50 skips/day
• Profile boost x2
• Verified badge

🔥 *Gold VIP* — ₹499/month
• Priority matchmaking
• Unlimited skips
• HD media sharing
• Exclusive rooms
• Incognito mode

👑 *Royal VIP* — ₹999/month
• Supreme priority queue
• Profile boost x5
• AI dating assistant
• All Gold features
• Custom themes
• No ads

🌌 *Supreme VIP* — ₹1999/month
• God-tier matchmaking
• Direct message anyone
• All Royal features
• Supreme badge
• Custom AI persona
• Revenue sharing
${DIVIDER}`,

  giftSent: (giftEmoji, giftName, coins) =>
`🎁 *Gift Sent!*

You sent ${giftEmoji} *${giftName}*!
💸 Cost: ${coins} coins

_Your generosity has been noticed! ✨_`,

  giftReceived: (giftEmoji, giftName, senderName) =>
`🎁 *You received a gift!*

${giftEmoji} *${giftName}*
💌 From: ${senderName || 'Someone Special'}

_Someone is thinking of you! 💕_`,

  dailyBonus: (coins, gems, streak) =>
`🎁 *Daily Bonus Claimed!*

${DIVIDER}
🪙 +${coins} Coins
💎 +${gems} Gems
🔥 Streak: ${streak} days

${streak >= 7 ? '🏆 Week streak bonus unlocked!' : ''}
${streak >= 30 ? '🌟 Month streak bonus unlocked!' : ''}
${DIVIDER}
_Come back tomorrow for more rewards!_`,

  achievementUnlocked: (achievement) =>
`🏅 *Achievement Unlocked!*

${achievement.emoji} *${achievement.name}*
📝 ${achievement.description}

${achievement.reward_coins ? `🪙 +${achievement.reward_coins} Coins` : ''}
${achievement.reward_gems ? `💎 +${achievement.reward_gems} Gems` : ''}

_Keep going — more achievements await!_ 🚀`,

  aiPickupLine: (line) =>
`💌 *AI Pickup Line*

"${line}"

_Powered by Velora AI_ 🧠`,

  leaderboardEntry: (rank, name, score, badge) => {
    const medal = rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : `#${rank}`;
    return `${medal} ${name} ${badge || ''} — ${score.toLocaleString()}`;
  },

  eventCard: (event) =>
`📆 *${event.emoji || '🎉'} ${event.title}*

📝 ${event.description || ''}
⏰ Ends: ${moment(event.ends_at).fromNow()}
🏆 Reward: ${event.reward_coins} coins + ${event.reward_gems} gems
${event.max_participants ? `👥 Max: ${event.max_participants} users` : ''}`,

  reportSent: () =>
`⚠️ *Report Submitted*

✅ Your report has been received
🛡️ Our moderation team will review it within 24 hours
🔒 Reporter identity is protected

Thank you for keeping Velora safe! 🌟`,

  statsCard: (stats, profile) =>
`📊 *My Statistics*

${DIVIDER}
💬 Total Messages: *${(stats.total_messages || 0).toLocaleString()}*
🤝 Total Matches: *${stats.total_matches || 0}*
⏱️ Chat Time: *${stats.total_chat_minutes || 0} mins*
🎁 Gifts Sent: *${stats.total_gifts_sent || 0}*
🎁 Gifts Received: *${stats.total_gifts_received || 0}*
❤️ Likes Sent: *${stats.total_likes_sent || 0}*
❤️ Likes Received: *${stats.total_likes_received || 0}*
👥 Referrals: *${stats.total_referrals || 0}*
👣 Followers: *${stats.followers_count || 0}*
⭐ Popularity Score: *${stats.popularity_score || 0}*
${DIVIDER}
🎭 Rank: ${getRankBadge(stats.popularity_score || 0)}`,

  adminDashboard: (data) =>
`🎛️ *Admin Dashboard*

${DIVIDER}
👥 Total Users: *${data.totalUsers || 0}*
🟢 Online Now: *${data.onlineUsers || 0}*
💬 Active Chats: *${data.activeChats || 0}*
⏳ Queued: *${data.queuedUsers || 0}*

💎 VIP Users: *${data.vipUsers || 0}*
🚫 Banned: *${data.bannedUsers || 0}*
⚠️ Pending Reports: *${data.pendingReports || 0}*

💰 Revenue Today: ₹*${data.revenueToday || 0}*
📈 New Users Today: *${data.newUsersToday || 0}*
${DIVIDER}`,
};

// ━━━━━━━━━━━━━━━━━━━━━
// HELPERS
// ━━━━━━━━━━━━━━━━━━━━━
function getVipBadge(level) {
  const badges = {
    silver: '💠 Silver VIP',
    gold: '🔥 Gold VIP',
    royal: '👑 Royal VIP',
    supreme: '🌌 Supreme VIP',
  };
  return badges[level?.toLowerCase()] || '';
}

function getRankBadge(score) {
  if (score >= 10000) return '🌌 Supreme';
  if (score >= 5000) return '👑 Royal';
  if (score >= 2000) return '💎 Diamond';
  if (score >= 1000) return '🥇 Gold';
  if (score >= 500) return '🥈 Silver';
  if (score >= 100) return '🥉 Bronze';
  return '🌱 Newcomer';
}

function capitalize(str) {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1);
}

module.exports = { messages, getVipBadge, getRankBadge, capitalize, DIVIDER };
