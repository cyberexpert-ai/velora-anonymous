'use strict';
const { matchingKeyboard, matchFiltersKeyboard, chatSearchKeyboard, activeChatKeyboard, backToMainKeyboard } = require('../utils/keyboards');
const { addToQueue, removeFromQueue, disconnectMatch, relayMessage } = require('../services/matchmaker');
const { getSession, getProfile, safeEditOrReply, safeCbAnswer } = require('../utils/helpers');
const { messages } = require('../utils/messages');
const { query } = require('../database/db');

async function showMatchingMenu(ctx) {
  const userId = ctx.from.id;
  const profile = await getProfile(userId);
  
  if (!profile?.is_profile_complete) {
    await safeEditOrReply(ctx,
      `⚠️ *Profile Required*\n\nComplete your profile to start matching!\nSend /start to set it up.`,
      { parse_mode: 'Markdown', ...backToMainKeyboard() }
    );
    return;
  }
  
  await safeEditOrReply(ctx,
    `🔍 *Start Matching*\n\n_Who would you like to connect with?_\n\nChoose your preference below ↓`,
    { parse_mode: 'Markdown', ...matchingKeyboard() }
  );
}

async function handleMatchGender(ctx, gender) {
  const userId = ctx.from.id;
  await safeCbAnswer(ctx, `🔍 Searching for ${gender === 'both' ? 'everyone' : gender}...`);
  await startSearching(ctx, userId, { genderPref: gender, matchType: 'random' });
}

async function handleMatchType(ctx, type) {
  const userId = ctx.from.id;
  await safeCbAnswer(ctx, '🔍 Finding your match...');
  
  const prefs = { matchType: type };
  
  if (type === 'vip') prefs.vipOnly = true;
  if (type === 'nearby') {
    const profile = await getProfile(userId);
    prefs.country = profile?.country;
  }
  
  await startSearching(ctx, userId, prefs);
}

async function handleMatchInterest(ctx, interest) {
  const userId = ctx.from.id;
  await safeCbAnswer(ctx, `🎯 Finding ${interest} lovers...`);
  await startSearching(ctx, userId, { matchType: 'interest', interestFilter: interest });
}

async function startSearching(ctx, userId, preferences = {}) {
  const session = await getSession(userId);
  
  if (session?.state === 'chatting') {
    await ctx.reply('⚠️ You are already in a chat! Disconnect first.', activeChatKeyboard());
    return;
  }
  
  if (session?.state === 'queued') {
    await ctx.reply('⏳ Already searching... Please wait!', chatSearchKeyboard());
    return;
  }
  
  // Add to queue
  await addToQueue(userId, preferences);
  
  await safeEditOrReply(ctx,
    messages.searching(preferences),
    { parse_mode: 'Markdown', ...chatSearchKeyboard() }
  );
}

async function handleCancelSearch(ctx) {
  const userId = ctx.from.id;
  await safeCbAnswer(ctx, '❌ Search cancelled');
  await removeFromQueue(userId);
  
  await safeEditOrReply(ctx,
    `❌ *Search Cancelled*\n\nReady when you are! Hit 🔍 Start Matching anytime.`,
    { parse_mode: 'Markdown', ...backToMainKeyboard() }
  );
}

async function handleChatNext(ctx) {
  const userId = ctx.from.id;
  await safeCbAnswer(ctx, '⏭ Finding next match...');
  
  // Disconnect current
  await disconnectMatch(ctx.telegram || ctx, userId);
  
  // Immediately search again
  await startSearching(ctx, userId, {});
}

async function handleChatDisconnect(ctx) {
  const userId = ctx.from.id;
  await safeCbAnswer(ctx, '❌ Disconnected');
  
  // Get stats before disconnecting
  const sessionRes = await query(`SELECT match_id, matched_with FROM user_sessions WHERE user_id = $1`, [userId]);
  const session = sessionRes.rows[0];
  
  let msgCount = 0;
  if (session?.match_id) {
    const res = await query(
      `SELECT COUNT(*) as cnt FROM chat_history WHERE match_id = $1 AND sender_id = $2`,
      [session.match_id, userId]
    );
    msgCount = parseInt(res.rows[0]?.cnt) || 0;
  }
  
  await disconnectMatch(ctx.telegram, userId);
  
  await safeEditOrReply(ctx,
    messages.disconnected(msgCount, null),
    { parse_mode: 'Markdown', ...backToMainKeyboard() }
  );
}

async function handleChatAiSuggest(ctx) {
  const { AI_ICEBREAKERS } = require('../utils/constants');
  const { randomElement } = require('../utils/helpers');
  await safeCbAnswer(ctx);
  
  const suggestion = randomElement(AI_ICEBREAKERS);
  await ctx.reply(
    `🧠 *AI Suggestion*\n\n💡 Try saying:\n\n_"${suggestion}"_`,
    { parse_mode: 'Markdown' }
  );
}

async function handleChatSave(ctx) {
  const userId = ctx.from.id;
  const session = await getSession(userId);
  
  if (!session?.match_id) {
    await safeCbAnswer(ctx, '⚠️ No active chat to save', true);
    return;
  }
  
  await safeCbAnswer(ctx, '📌 Chat saved!');
  
  const msgCount = await query(
    `SELECT COUNT(*) as cnt FROM chat_history WHERE match_id = $1`,
    [session.match_id]
  );
  
  await query(`
    INSERT INTO saved_chats (user_id, match_id, message_count)
    VALUES ($1, $2, $3)
    ON CONFLICT DO NOTHING
  `, [userId, session.match_id, parseInt(msgCount.rows[0]?.cnt) || 0]);
  
  await ctx.reply(`📌 *Chat saved!*\n\nFind it in 📜 Chat History.`, { parse_mode: 'Markdown' });
}

async function handleChatTranslate(ctx) {
  await safeCbAnswer(ctx);
  await ctx.reply(
    `🌐 *Auto Translate*\n\n_Translation is automatically applied to incoming messages._\n\n` +
    `💡 Tip: Use /translate [text] to translate any message manually.`,
    { parse_mode: 'Markdown' }
  );
}

async function handleChatVoiceCall(ctx) {
  await safeCbAnswer(ctx);
  await ctx.reply(
    `🎙 *Voice Call*\n\n` +
    `📞 Voice calling is available in the Telegram voice chat feature.\n` +
    `💎 *VIP users* can initiate voice connections directly!\n\n` +
    `_Upgrade to VIP for full voice features._`,
    { parse_mode: 'Markdown' }
  );
}

async function handleChatVideoRequest(ctx) {
  const { getActiveVip } = require('../utils/helpers');
  const userId = ctx.from.id;
  const vip = await getActiveVip(userId);
  
  if (!vip || !['gold', 'royal', 'supreme'].includes(vip.vip_level)) {
    await safeCbAnswer(ctx, '💎 VIP Gold+ required for Video!', true);
    return;
  }
  await safeCbAnswer(ctx);
  await ctx.reply(`📹 *Video Request Sent!*\n\nWaiting for partner to accept...`, { parse_mode: 'Markdown' });
}

async function handleChatAddFriend(ctx) {
  const userId = ctx.from.id;
  const session = await getSession(userId);
  await safeCbAnswer(ctx);
  
  if (!session?.matched_with) {
    await safeCbAnswer(ctx, '⚠️ No active chat!', true);
    return;
  }
  
  const partnerId = session.matched_with;
  
  await query(`
    INSERT INTO friends (user_id, friend_id, status) VALUES ($1, $2, 'pending')
    ON CONFLICT DO NOTHING
  `, [userId, partnerId]);
  
  try {
    await ctx.telegram.sendMessage(partnerId,
      `👋 *Friend Request!*\n\nYour chat partner wants to be friends!\n\n_Accept in 👥 Social Hub → 📨 Friend Requests_`,
      { parse_mode: 'Markdown' }
    );
  } catch {}
  
  await ctx.reply(`❤️ *Friend request sent!*\n\nThey'll be notified. 📩`, { parse_mode: 'Markdown' });
}

async function handleChatReport(ctx) {
  const userId = ctx.from.id;
  const session = await getSession(userId);
  await safeCbAnswer(ctx);
  
  if (!session?.matched_with) return;
  
  const { Markup } = require('telegraf');
  await ctx.reply(
    `⚠️ *Report User*\n\nWhat's the issue?`,
    {
      parse_mode: 'Markdown',
      ...Markup.inlineKeyboard([
        [Markup.button.callback('🔞 Inappropriate Content', `report:user:${session.matched_with}:inappropriate`)],
        [Markup.button.callback('💀 Harassment', `report:user:${session.matched_with}:harassment`)],
        [Markup.button.callback('🤖 Spam/Bot', `report:user:${session.matched_with}:spam`)],
        [Markup.button.callback('🔗 Scam Links', `report:user:${session.matched_with}:scam`)],
        [Markup.button.callback('❌ Cancel', 'cancel')],
      ])
    }
  );
}

async function handleRelayMessage(bot, ctx) {
  const userId = ctx.from.id;
  const session = await getSession(userId);
  
  if (session?.state !== 'chatting') return false;
  
  return relayMessage(bot, userId, ctx);
}

module.exports = {
  showMatchingMenu,
  handleMatchGender,
  handleMatchType,
  handleMatchInterest,
  startSearching,
  handleCancelSearch,
  handleChatNext,
  handleChatDisconnect,
  handleChatAiSuggest,
  handleChatSave,
  handleChatTranslate,
  handleChatVoiceCall,
  handleChatVideoRequest,
  handleChatAddFriend,
  handleChatReport,
  handleRelayMessage,
};
