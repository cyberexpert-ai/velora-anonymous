'use strict';
const { query } = require('../database/db');
const { adminPanelKeyboard, backToMainKeyboard } = require('../utils/keyboards');
const { messages, DIVIDER } = require('../utils/messages');
const { isAdmin, getProfile, addCoins, addGems, safeEditOrReply, safeCbAnswer, setSession, getSession } = require('../utils/helpers');
const { logger } = require('../middleware/logger');

async function checkAdmin(ctx) {
  const userId = ctx.from?.id;
  if (!await isAdmin(userId)) {
    try { await ctx.reply('⛔ Access denied.'); } catch {}
    return false;
  }
  return true;
}

async function logAdminAction(adminId, action, targetId = null, details = '') {
  await query(`
    INSERT INTO admin_logs (admin_id, action, target_user_id, details)
    VALUES ($1, $2, $3, $4)
  `, [adminId, action, targetId, details]);
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// ADMIN PANEL MAIN
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
async function showAdminPanel(ctx) {
  if (!await checkAdmin(ctx)) return;
  
  const dashboard = await getDashboardData();
  
  await safeEditOrReply(ctx,
    messages.adminDashboard(dashboard),
    { parse_mode: 'Markdown', ...adminPanelKeyboard() }
  );
}

async function getDashboardData() {
  const [
    totalRes, onlineRes, chatsRes, queueRes, vipRes, bannedRes, reportsRes, newTodayRes
  ] = await Promise.all([
    query(`SELECT COUNT(*) as cnt FROM users`),
    query(`SELECT COUNT(*) as cnt FROM users WHERE last_active > NOW() - INTERVAL '5 minutes'`),
    query(`SELECT COUNT(*) as cnt FROM active_matches WHERE is_active = TRUE`),
    query(`SELECT COUNT(*) as cnt FROM match_queue`),
    query(`SELECT COUNT(*) as cnt FROM vip_subscriptions WHERE is_active = TRUE AND expires_at > NOW()`),
    query(`SELECT COUNT(*) as cnt FROM users WHERE is_banned = TRUE`),
    query(`SELECT COUNT(*) as cnt FROM reports WHERE status = 'pending'`),
    query(`SELECT COUNT(*) as cnt FROM users WHERE created_at > NOW() - INTERVAL '24 hours'`),
  ]);
  
  return {
    totalUsers: totalRes.rows[0]?.cnt || 0,
    onlineUsers: onlineRes.rows[0]?.cnt || 0,
    activeChats: chatsRes.rows[0]?.cnt || 0,
    queuedUsers: queueRes.rows[0]?.cnt || 0,
    vipUsers: vipRes.rows[0]?.cnt || 0,
    bannedUsers: bannedRes.rows[0]?.cnt || 0,
    pendingReports: reportsRes.rows[0]?.cnt || 0,
    newUsersToday: newTodayRes.rows[0]?.cnt || 0,
    revenueToday: 0,
  };
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// /broadcast
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
async function handleBroadcast(ctx, bot) {
  if (!await checkAdmin(ctx)) return;
  
  const text = ctx.message.text.replace('/broadcast', '').trim();
  if (!text) {
    await ctx.reply('Usage: /broadcast <message>\n\nExample:\n/broadcast 🎉 Double coins event is live!');
    return;
  }
  
  await ctx.reply('📢 Starting broadcast...');
  
  const usersRes = await query(`SELECT id FROM users WHERE is_banned = FALSE LIMIT 100000`);
  let success = 0, failed = 0;
  
  for (const user of usersRes.rows) {
    try {
      await bot.telegram.sendMessage(user.id,
        `📢 *Announcement from Velora*\n\n${text}`,
        { parse_mode: 'Markdown' }
      );
      success++;
    } catch {
      failed++;
    }
    
    // Rate limit
    if (success % 30 === 0) {
      await new Promise(r => setTimeout(r, 1000));
    }
  }
  
  await ctx.reply(`✅ Broadcast complete!\n\n✅ Sent: ${success}\n❌ Failed: ${failed}`);
  await logAdminAction(ctx.from.id, 'broadcast', null, `Sent to ${success} users`);
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// /ban, /unban
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
async function handleBan(ctx) {
  if (!await checkAdmin(ctx)) return;
  
  const parts = ctx.message.text.split(' ');
  const targetId = parseInt(parts[1]);
  const reason = parts.slice(2).join(' ') || 'Violation of Terms of Service';
  
  if (!targetId) {
    await ctx.reply('Usage: /ban <user_id> [reason]');
    return;
  }
  
  if (await isAdmin(targetId)) {
    await ctx.reply('⛔ Cannot ban another admin.');
    return;
  }
  
  await query(`
    UPDATE users SET is_banned = TRUE, ban_reason = $2, ban_until = NULL WHERE id = $1
  `, [targetId, reason]);
  
  // Disconnect if in chat
  const sessionRes = await query(`SELECT state, matched_with FROM user_sessions WHERE user_id = $1`, [targetId]);
  const session = sessionRes.rows[0];
  if (session?.state === 'chatting' && session?.matched_with) {
    try {
      await ctx.telegram.sendMessage(session.matched_with,
        '❌ Your chat partner has been disconnected.',
      );
    } catch {}
  }
  
  try {
    await ctx.telegram.sendMessage(targetId,
      `🚫 *Your account has been suspended.*\n\n📋 Reason: ${reason}\n\nContact @VeloraSupport to appeal.`,
      { parse_mode: 'Markdown' }
    );
  } catch {}
  
  await ctx.reply(`✅ User ${targetId} banned.\nReason: ${reason}`);
  await logAdminAction(ctx.from.id, 'ban', targetId, reason);
}

async function handleUnban(ctx) {
  if (!await checkAdmin(ctx)) return;
  
  const targetId = parseInt(ctx.message.text.split(' ')[1]);
  if (!targetId) { await ctx.reply('Usage: /unban <user_id>'); return; }
  
  await query(`UPDATE users SET is_banned = FALSE, ban_reason = NULL WHERE id = $1`, [targetId]);
  
  try {
    await ctx.telegram.sendMessage(targetId,
      `✅ *Your account has been restored!*\n\nWelcome back to Velora Anonymous. 🌌`,
      { parse_mode: 'Markdown' }
    );
  } catch {}
  
  await ctx.reply(`✅ User ${targetId} unbanned.`);
  await logAdminAction(ctx.from.id, 'unban', targetId);
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// /mute, /unmute
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
async function handleMute(ctx) {
  if (!await checkAdmin(ctx)) return;
  
  const parts = ctx.message.text.split(' ');
  const targetId = parseInt(parts[1]);
  const hours = parseInt(parts[2]) || 24;
  
  if (!targetId) { await ctx.reply('Usage: /mute <user_id> [hours]'); return; }
  
  const muteUntil = new Date(Date.now() + hours * 3600000);
  await query(`UPDATE users SET is_muted = TRUE, mute_until = $2 WHERE id = $1`, [targetId, muteUntil]);
  
  try {
    await ctx.telegram.sendMessage(targetId,
      `🔇 *You have been muted for ${hours} hour(s).*\n\nYou cannot send messages during this period.`,
      { parse_mode: 'Markdown' }
    );
  } catch {}
  
  await ctx.reply(`✅ User ${targetId} muted for ${hours} hours.`);
  await logAdminAction(ctx.from.id, 'mute', targetId, `${hours}h`);
}

async function handleUnmute(ctx) {
  if (!await checkAdmin(ctx)) return;
  const targetId = parseInt(ctx.message.text.split(' ')[1]);
  if (!targetId) { await ctx.reply('Usage: /unmute <user_id>'); return; }
  
  await query(`UPDATE users SET is_muted = FALSE, mute_until = NULL WHERE id = $1`, [targetId]);
  await ctx.reply(`✅ User ${targetId} unmuted.`);
  await logAdminAction(ctx.from.id, 'unmute', targetId);
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// /vip
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
async function handleGrantVip(ctx) {
  if (!await checkAdmin(ctx)) return;
  
  const parts = ctx.message.text.split(' ');
  const targetId = parseInt(parts[1]);
  const level = parts[2] || 'gold';
  const days = parseInt(parts[3]) || 30;
  
  if (!targetId) { await ctx.reply('Usage: /vip <user_id> [level] [days]\nLevels: silver, gold, royal, supreme'); return; }
  
  const expiresAt = new Date(Date.now() + days * 86400000);
  
  await query(`UPDATE vip_subscriptions SET is_active = FALSE WHERE user_id = $1`, [targetId]);
  await query(`
    INSERT INTO vip_subscriptions (user_id, vip_level, expires_at, payment_method)
    VALUES ($1, $2, $3, 'admin_grant')
  `, [targetId, level, expiresAt]);
  
  try {
    await ctx.telegram.sendMessage(targetId,
      `🎉 *VIP Activated!*\n\n${level.toUpperCase()} VIP granted by admin!\n⏰ Valid for ${days} days.\n\nEnjoy your premium experience! 💎`,
      { parse_mode: 'Markdown' }
    );
  } catch {}
  
  await ctx.reply(`✅ Granted ${level} VIP to user ${targetId} for ${days} days.`);
  await logAdminAction(ctx.from.id, 'grant_vip', targetId, `${level} - ${days} days`);
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// /coins, /gems
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
async function handleAdminCoins(ctx) {
  if (!await checkAdmin(ctx)) return;
  
  const parts = ctx.message.text.split(' ');
  const targetId = parseInt(parts[1]);
  const amount = parseInt(parts[2]);
  
  if (!targetId || isNaN(amount)) { await ctx.reply('Usage: /coins <user_id> <amount>'); return; }
  
  await addCoins(targetId, amount, 'Admin reward', amount > 0 ? 'earn' : 'spend');
  
  try {
    await ctx.telegram.sendMessage(targetId,
      `🪙 *${amount > 0 ? '+' : ''}${amount} Coins* ${amount > 0 ? 'added' : 'removed'} by admin!`,
      { parse_mode: 'Markdown' }
    );
  } catch {}
  
  await ctx.reply(`✅ ${amount > 0 ? 'Added' : 'Removed'} ${Math.abs(amount)} coins ${amount > 0 ? 'to' : 'from'} user ${targetId}.`);
  await logAdminAction(ctx.from.id, 'edit_coins', targetId, `${amount} coins`);
}

async function handleAdminGems(ctx) {
  if (!await checkAdmin(ctx)) return;
  
  const parts = ctx.message.text.split(' ');
  const targetId = parseInt(parts[1]);
  const amount = parseInt(parts[2]);
  
  if (!targetId || isNaN(amount)) { await ctx.reply('Usage: /gems <user_id> <amount>'); return; }
  
  await addGems(targetId, amount, 'Admin reward');
  await ctx.reply(`✅ ${amount > 0 ? 'Added' : 'Removed'} ${Math.abs(amount)} gems ${amount > 0 ? 'to' : 'from'} user ${targetId}.`);
  await logAdminAction(ctx.from.id, 'edit_gems', targetId, `${amount} gems`);
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// /stats
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
async function handleAdminStats(ctx) {
  if (!await checkAdmin(ctx)) return;
  
  const data = await getDashboardData();
  
  const topUsersRes = await query(`
    SELECT p.display_name, us.total_messages, us.total_matches
    FROM user_stats us
    JOIN profiles p ON p.user_id = us.user_id
    ORDER BY us.total_messages DESC LIMIT 5
  `);
  
  let text = `📈 *Platform Analytics*\n\n${DIVIDER}\n`;
  text += `👥 Total Users: ${data.totalUsers}\n`;
  text += `🟢 Online: ${data.onlineUsers}\n`;
  text += `💬 Active Chats: ${data.activeChats}\n`;
  text += `⏳ In Queue: ${data.queuedUsers}\n`;
  text += `💎 VIP Users: ${data.vipUsers}\n`;
  text += `🚫 Banned: ${data.bannedUsers}\n`;
  text += `⚠️ Reports: ${data.pendingReports}\n`;
  text += `📈 New Today: ${data.newUsersToday}\n\n`;
  
  if (topUsersRes.rows.length > 0) {
    text += `*🏆 Top Active Users:*\n`;
    topUsersRes.rows.forEach((u, i) => {
      text += `${i + 1}. ${u.display_name || 'Anon'} — ${u.total_messages || 0} msgs\n`;
    });
  }
  
  text += DIVIDER;
  await ctx.reply(text, { parse_mode: 'Markdown' });
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// /reports
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
async function handleAdminReports(ctx) {
  if (!await checkAdmin(ctx)) return;
  
  const res = await query(`
    SELECT r.*, p1.display_name as reporter_name, p2.display_name as reported_name
    FROM reports r
    LEFT JOIN profiles p1 ON p1.user_id = r.reporter_id
    LEFT JOIN profiles p2 ON p2.user_id = r.reported_id
    WHERE r.status = 'pending'
    ORDER BY r.created_at ASC LIMIT 10
  `);
  
  if (res.rows.length === 0) {
    await ctx.reply('✅ No pending reports!');
    return;
  }
  
  let text = `⚠️ *Pending Reports (${res.rows.length})*\n\n${DIVIDER}\n`;
  
  for (const r of res.rows) {
    text += `\n🆔 ID: ${r.id.substring(0, 8)}\n`;
    text += `Reporter: ${r.reporter_name || r.reporter_id}\n`;
    text += `Reported: ${r.reported_name || r.reported_id}\n`;
    text += `Reason: ${r.reason}\n`;
    text += `Time: ${new Date(r.created_at).toLocaleString()}\n`;
    text += `━━━━━━━━\n`;
  }
  
  await ctx.reply(text, {
    parse_mode: 'Markdown',
    ...require('telegraf').Markup.inlineKeyboard([
      [require('telegraf').Markup.button.callback('🚫 Ban Reported Users', 'admin:ban_reported')],
      [require('telegraf').Markup.button.callback('✅ Clear All', 'admin:clear_reports')],
    ])
  });
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// /user (lookup)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
async function handleUserLookup(ctx) {
  if (!await checkAdmin(ctx)) return;
  
  const targetId = parseInt(ctx.message.text.split(' ')[1]);
  if (!targetId) { await ctx.reply('Usage: /user <user_id>'); return; }
  
  const [userRes, profileRes, walletRes, vipRes, statsRes] = await Promise.all([
    query(`SELECT * FROM users WHERE id = $1`, [targetId]),
    query(`SELECT * FROM profiles WHERE user_id = $1`, [targetId]),
    query(`SELECT * FROM wallets WHERE user_id = $1`, [targetId]),
    query(`SELECT * FROM vip_subscriptions WHERE user_id = $1 AND is_active = TRUE AND expires_at > NOW()`, [targetId]),
    query(`SELECT * FROM user_stats WHERE user_id = $1`, [targetId]),
  ]);
  
  const user = userRes.rows[0];
  const profile = profileRes.rows[0];
  const wallet = walletRes.rows[0];
  const vip = vipRes.rows[0];
  const stats = statsRes.rows[0];
  
  if (!user) { await ctx.reply('❌ User not found.'); return; }
  
  let text = `👤 *User Lookup: ${targetId}*\n\n${DIVIDER}\n`;
  text += `TG Username: @${user.telegram_username || 'N/A'}\n`;
  text += `Name: ${user.first_name || 'N/A'}\n`;
  text += `Banned: ${user.is_banned ? '🚫 YES' : '✅ NO'}\n`;
  text += `Muted: ${user.is_muted ? '🔇 YES' : '✅ NO'}\n`;
  text += `Joined: ${new Date(user.created_at).toLocaleDateString()}\n`;
  text += `Last Active: ${new Date(user.last_active).toLocaleString()}\n\n`;
  
  if (profile) {
    text += `Display Name: ${profile.display_name || 'N/A'}\n`;
    text += `Gender: ${profile.gender || 'N/A'}\n`;
    text += `Age: ${profile.age || 'N/A'}\n`;
    text += `Country: ${profile.country || 'N/A'}\n`;
    text += `Verified: ${profile.is_verified ? '✅' : '❌'}\n\n`;
  }
  
  if (wallet) {
    text += `🪙 Coins: ${wallet.coins}\n`;
    text += `💎 Gems: ${wallet.gems}\n`;
    text += `Streak: ${wallet.daily_streak || 0} days\n\n`;
  }
  
  if (vip) text += `VIP: ${vip.vip_level.toUpperCase()} (expires ${new Date(vip.expires_at).toLocaleDateString()})\n\n`;
  
  if (stats) {
    text += `Total Matches: ${stats.total_matches || 0}\n`;
    text += `Total Messages: ${stats.total_messages || 0}\n`;
    text += `Popularity: ${stats.popularity_score || 0}\n`;
  }
  
  text += DIVIDER;
  
  const { Markup } = require('telegraf');
  await ctx.reply(text, {
    parse_mode: 'Markdown',
    ...Markup.inlineKeyboard([
      [
        Markup.button.callback('🚫 Ban', `admin:quickban:${targetId}`),
        Markup.button.callback('💎 Give VIP', `admin:quickvip:${targetId}`),
      ],
      [
        Markup.button.callback('🪙 +500 Coins', `admin:quickcoins:${targetId}`),
        Markup.button.callback('✅ Verify', `admin:quickverify:${targetId}`),
      ],
    ])
  });
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// /event
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
async function handleCreateEvent(ctx) {
  if (!await checkAdmin(ctx)) return;
  
  const text = ctx.message.text.replace('/event', '').trim();
  if (!text) {
    await ctx.reply(
      'Usage: /event <title>|<description>|<reward_coins>|<reward_gems>|<hours>\n\n' +
      'Example:\n/event 🎉 Speed Dating Night|Join speed dating and win prizes!|100|10|24'
    );
    return;
  }
  
  const parts = text.split('|').map(p => p.trim());
  if (parts.length < 5) { await ctx.reply('⚠️ Need all 5 parameters separated by |'); return; }
  
  const [title, desc, coins, gems, hours] = parts;
  const endsAt = new Date(Date.now() + parseInt(hours) * 3600000);
  
  await query(`
    INSERT INTO events (title, description, reward_coins, reward_gems, starts_at, ends_at, created_by)
    VALUES ($1, $2, $3, $4, NOW(), $5, $6)
  `, [title, desc, parseInt(coins) || 0, parseInt(gems) || 0, endsAt, ctx.from.id]);
  
  await ctx.reply(`✅ Event created!\n\n📆 *${title}*\n⏰ Ends: ${endsAt.toLocaleString()}`);
  await logAdminAction(ctx.from.id, 'create_event', null, title);
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// ADMIN CALLBACK ACTIONS
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
async function handleAdminCallback(ctx, data, bot) {
  if (!await checkAdmin(ctx)) return;
  
  if (data === 'admin:dashboard') {
    await showAdminPanel(ctx);
    return;
  }
  
  if (data === 'admin:broadcast') {
    await setSession(ctx.from.id, { state: 'admin_broadcast' });
    await safeCbAnswer(ctx);
    await ctx.reply('📢 Enter your broadcast message:');
    return;
  }
  
  if (data === 'admin:user_lookup') {
    await setSession(ctx.from.id, { state: 'admin_user_lookup' });
    await safeCbAnswer(ctx);
    await ctx.reply('🔍 Enter the user ID to look up:');
    return;
  }
  
  if (data === 'admin:reports') {
    await safeCbAnswer(ctx);
    await handleAdminReports(ctx);
    return;
  }
  
  if (data === 'admin:clear_reports') {
    await safeCbAnswer(ctx, '✅ Cleared!');
    await query(`UPDATE reports SET status = 'reviewed' WHERE status = 'pending'`);
    await ctx.reply('✅ All reports marked as reviewed.');
    return;
  }
  
  if (data === 'admin:analytics') {
    await safeCbAnswer(ctx);
    await handleAdminStats(ctx);
    return;
  }
  
  if (data.startsWith('admin:quickban:')) {
    const targetId = parseInt(data.split(':')[2]);
    await safeCbAnswer(ctx, '🚫 Banning...');
    await query(`UPDATE users SET is_banned = TRUE, ban_reason = 'Admin action' WHERE id = $1`, [targetId]);
    await ctx.reply(`✅ User ${targetId} banned.`);
    await logAdminAction(ctx.from.id, 'quickban', targetId);
    return;
  }
  
  if (data.startsWith('admin:quickvip:')) {
    const targetId = parseInt(data.split(':')[2]);
    await safeCbAnswer(ctx, '💎 Granting VIP...');
    const expiresAt = new Date(Date.now() + 30 * 86400000);
    await query(`UPDATE vip_subscriptions SET is_active = FALSE WHERE user_id = $1`, [targetId]);
    await query(`INSERT INTO vip_subscriptions (user_id, vip_level, expires_at, payment_method) VALUES ($1, 'gold', $2, 'admin')`, [targetId, expiresAt]);
    await ctx.reply(`✅ Gold VIP granted to user ${targetId}.`);
    return;
  }
  
  if (data.startsWith('admin:quickcoins:')) {
    const targetId = parseInt(data.split(':')[2]);
    await safeCbAnswer(ctx, '🪙 Adding coins...');
    await addCoins(targetId, 500, 'Admin reward', 'earn');
    await ctx.reply(`✅ Added 500 coins to user ${targetId}.`);
    return;
  }
  
  if (data.startsWith('admin:quickverify:')) {
    const targetId = parseInt(data.split(':')[2]);
    await safeCbAnswer(ctx, '✅ Verifying...');
    await query(`UPDATE profiles SET is_verified = TRUE WHERE user_id = $1`, [targetId]);
    await ctx.reply(`✅ User ${targetId} verified.`);
    return;
  }
}

module.exports = {
  showAdminPanel,
  handleBroadcast,
  handleBan, handleUnban,
  handleMute, handleUnmute,
  handleGrantVip,
  handleAdminCoins, handleAdminGems,
  handleAdminStats,
  handleAdminReports,
  handleUserLookup,
  handleCreateEvent,
  handleAdminCallback,
};
