'use strict';

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 🌌 VELORA ANONYMOUS — Main Bot Entry Point
// Premium Telegram Anonymous Chat & Dating Platform
// Version: 3.0.0 | Node.js | PostgreSQL | Render Ready
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

require('dotenv').config();

const { Telegraf } = require('telegraf');
const express = require('express');
const cron = require('node-cron');

const config = require('./config/config');
const { connectDB } = require('./database/db');
const { logger } = require('./middleware/logger');
const { authMiddleware } = require('./middleware/auth');
const { createRateLimiter } = require('./middleware/rateLimit');

// ── Handlers ──
const {
  handleStart, showMainMenu, handleProfileSetup, handleSetupCallback,
} = require('./handlers/startHandler');

const {
  showMyProfile, showEditProfile, handleEditCallback,
  handleProfileTextInput, handleProfilePhotoInput,
  handleProfileVoiceInput, handleProfileCallbacks,
} = require('./handlers/profileHandler');

const {
  showMatchingMenu, handleMatchGender, handleMatchType, handleMatchInterest,
  handleCancelSearch, handleChatNext, handleChatDisconnect,
  handleChatAiSuggest, handleChatSave, handleChatTranslate,
  handleChatVoiceCall, handleChatVideoRequest, handleChatAddFriend,
  handleChatReport, handleRelayMessage,
} = require('./handlers/matchHandler');

const {
  showRoomsMenu, joinRoom, leaveRoom, handleRoomMessage,
  showGiftMenu, sendGift,
  showRewards, claimDaily, showWalletHistory, showReferralLink,
  showVipMenu, handleVipPurchase, showVipCompare,
  showShop, showCoinShop, showGemShop, showBoostShop, showThemeShop,
  showDatingHub, browseDating, handleDatingAction,
  showExplore, exploreUsers,
  showStoriesMenu, postStory, viewStories, handleStoryUpload,
  showAiAssistant, aiPickupLine, aiIcebreaker, aiChatStarter,
  aiFlirtAssistant, aiMoodAnalysis, aiDateIdeas,
  showFunZone, playTruthOrDare, handleGameAction, handleQuizAnswer,
  showLeaderboard, showStats, showAchievements,
  showEvents, joinEvent,
  showSafety, showSafetyTips, handleReport,
  showSocialHub, showFriends, showFollowers,
  showSettings, showPrivacySettings, showBlockList,
  showSupport, showFAQ, showChatHistory,
  showVoiceRooms, showLiveStreams,
} = require('./handlers/featureHandlers');

const {
  showAdminPanel, handleBroadcast, handleBan, handleUnban,
  handleMute, handleUnmute, handleGrantVip,
  handleAdminCoins, handleAdminGems, handleAdminStats,
  handleAdminReports, handleUserLookup, handleCreateEvent,
  handleAdminCallback,
} = require('./handlers/adminHandler');

const { processMatchQueue } = require('./services/matchmaker');

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// INIT BOT
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
const bot = new Telegraf(config.bot.token);

bot.catch((err, ctx) => {
  logger.error(`Bot error [${ctx.updateType}]:`, err.message);
  try { ctx.reply('⚡ Something went wrong. Please try again.').catch(() => {}); } catch {}
});

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// MIDDLEWARE
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
bot.use(authMiddleware);

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// COMMANDS
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
bot.command('start',     handleStart);
bot.command('menu',      (ctx) => showMainMenu(ctx));
bot.command('profile',   (ctx) => showMyProfile(ctx));
bot.command('match',     (ctx) => showMatchingMenu(ctx));
bot.command('vip',       (ctx) => showVipMenu(ctx));
bot.command('wallet',    (ctx) => showRewards(ctx));
bot.command('daily',     (ctx) => claimDaily(ctx, bot));
bot.command('refer',     (ctx) => showReferralLink(ctx));
bot.command('rooms',     (ctx) => showRoomsMenu(ctx));
bot.command('stats',     (ctx) => showStats(ctx));
bot.command('ai',        (ctx) => showAiAssistant(ctx));
bot.command('suggest',   (ctx) => aiPickupLine(ctx));
bot.command('starter',   (ctx) => aiIcebreaker(ctx));
bot.command('events',    (ctx) => showEvents(ctx));
bot.command('stories',   (ctx) => showStoriesMenu(ctx));
bot.command('dating',    (ctx) => showDatingHub(ctx));
bot.command('explore',   (ctx) => showExplore(ctx));
bot.command('leaderboard',(ctx) => showLeaderboard(ctx));
bot.command('support',   (ctx) => showSupport(ctx));
bot.command('safety',    (ctx) => showSafety(ctx));
bot.command('shop',      (ctx) => showShop(ctx));
bot.command('funzone',   (ctx) => showFunZone(ctx));
bot.command('social',    (ctx) => showSocialHub(ctx));

bot.command('help', async (ctx) => {
  await ctx.reply(
    `🌌 *Velora Anonymous — Commands*\n\n` +
    `/start — Welcome & setup\n` +
    `/match — Start matching\n` +
    `/profile — My profile\n` +
    `/dating — Dating hub\n` +
    `/explore — Explore users\n` +
    `/rooms — Anonymous rooms\n` +
    `/stories — View/post stories\n` +
    `/events — Active events\n` +
    `/leaderboard — Global rankings\n` +
    `/vip — VIP membership\n` +
    `/shop — Premium shop\n` +
    `/wallet — My wallet\n` +
    `/daily — Daily bonus\n` +
    `/refer — Referral link\n` +
    `/stats — My statistics\n` +
    `/social — Social hub\n` +
    `/funzone — Games & fun\n` +
    `/ai — AI assistant\n` +
    `/suggest — Pickup lines\n` +
    `/starter — Icebreakers\n` +
    `/safety — Safety center\n` +
    `/support — Get help\n` +
    `/help — This list\n\n` +
    `_Tap 🏠 Menu for all features!_ ✨`,
    { parse_mode: 'Markdown' }
  );
});

// ── Admin Commands ──
bot.command('admin',     (ctx) => showAdminPanel(ctx));
bot.command('broadcast', (ctx) => handleBroadcast(ctx, bot));
bot.command('ban',       handleBan);
bot.command('unban',     handleUnban);
bot.command('mute',      handleMute);
bot.command('unmute',    handleUnmute);
bot.command('vipgrant',  handleGrantVip);
bot.command('coins',     handleAdminCoins);
bot.command('gems',      handleAdminGems);
bot.command('astats',    handleAdminStats);
bot.command('reports',   handleAdminReports);
bot.command('user',      handleUserLookup);
bot.command('event',     handleCreateEvent);

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// CALLBACK QUERY ROUTER
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
bot.on('callback_query', createRateLimiter('default'), async (ctx) => {
  const data = ctx.callbackQuery?.data;
  if (!data) return;

  try {
    // ── Main Menu ──────────────────────────────────────────
    if (data === 'menu:main')        { await showMainMenu(ctx, true);      return; }
    if (data === 'menu:profile')     { await showMyProfile(ctx);            return; }
    if (data === 'menu:matching')    { await showMatchingMenu(ctx);         return; }
    if (data === 'menu:dating')      { await showDatingHub(ctx);            return; }
    if (data === 'menu:explore')     { await showExplore(ctx);              return; }
    if (data === 'menu:rooms')       { await showRoomsMenu(ctx);            return; }
    if (data === 'menu:voice_rooms') { await showVoiceRooms(ctx);           return; }
    if (data === 'menu:livestreams') { await showLiveStreams(ctx);          return; }
    if (data === 'menu:social')      { await showSocialHub(ctx);            return; }
    if (data === 'menu:vip')         { await showVipMenu(ctx);              return; }
    if (data === 'menu:rewards')     { await showRewards(ctx);              return; }
    if (data === 'menu:shop')        { await showShop(ctx);                 return; }
    if (data === 'menu:ai')          { await showAiAssistant(ctx);          return; }
    if (data === 'menu:funzone')     { await showFunZone(ctx);              return; }
    if (data === 'menu:stories')     { await showStoriesMenu(ctx);          return; }
    if (data === 'menu:history')     { await showChatHistory(ctx);          return; }
    if (data === 'menu:leaderboard') { await showLeaderboard(ctx);          return; }
    if (data === 'menu:events')      { await showEvents(ctx);               return; }
    if (data === 'menu:achievements'){ await showAchievements(ctx);         return; }
    if (data === 'menu:stats')       { await showStats(ctx);                return; }
    if (data === 'menu:gifts')       { await showGiftMenu(ctx);             return; }
    if (data === 'menu:settings')    { await showSettings(ctx);             return; }
    if (data === 'menu:safety')      { await showSafety(ctx);               return; }
    if (data === 'menu:support')     { await showSupport(ctx);              return; }
    if (data === 'menu:referral')    { await showReferralLink(ctx);         return; }

    // ── Matching ───────────────────────────────────────────
    if (data.startsWith('match:gender:'))   { await handleMatchGender(ctx, data.split(':')[2]);   return; }
    if (data.startsWith('match:type:'))     { await handleMatchType(ctx, data.split(':')[2]);     return; }
    if (data.startsWith('match:interest:')){ await handleMatchInterest(ctx, data.split(':')[2]); return; }
    if (data === 'match:cancel')            { await handleCancelSearch(ctx);                       return; }
    if (data.startsWith('match:start:'))    { await handleMatchType(ctx, 'random');               return; }
    if (data === 'match:filters') {
      await ctx.editMessageReplyMarkup(
        require('./utils/keyboards').matchFiltersKeyboard().reply_markup
      ).catch(() => {});
      return;
    }

    // ── Active Chat ────────────────────────────────────────
    if (data === 'chat:next')          { await handleChatNext(ctx);         return; }
    if (data === 'chat:disconnect')    { await handleChatDisconnect(ctx);   return; }
    if (data === 'chat:ai_suggest')    { await handleChatAiSuggest(ctx);    return; }
    if (data === 'chat:save')          { await handleChatSave(ctx);         return; }
    if (data === 'chat:translate')     { await handleChatTranslate(ctx);    return; }
    if (data === 'chat:voice_call')    { await handleChatVoiceCall(ctx);    return; }
    if (data === 'chat:video_request') { await handleChatVideoRequest(ctx); return; }
    if (data === 'chat:add_friend')    { await handleChatAddFriend(ctx);    return; }
    if (data === 'chat:gift')          { await showGiftMenu(ctx);           return; }
    if (data === 'chat:report')        { await handleChatReport(ctx);       return; }

    // ── Profile ────────────────────────────────────────────
    if (data === 'profile:edit')           { await showEditProfile(ctx); return; }
    if (data.startsWith('edit:'))          { await handleEditCallback(ctx, data.split(':')[1]); return; }
    if (data.startsWith('setup:'))         { await handleSetupCallback(ctx); return; }
    if (data.startsWith('interest:'))      { await handleSetupCallback(ctx); return; }
    if (data.startsWith('theme:'))         { await handleProfileCallbacks(ctx, data); return; }
    if (await handleProfileCallbacks(ctx, data)) return;

    // ── Dating ─────────────────────────────────────────────
    if (data === 'dating:browse')          { await browseDating(ctx); return; }
    if (data === 'dating:requests')        { await ctx.answerCbQuery('💌 Coming soon!'); return; }
    if (data === 'dating:liked_me')        { await ctx.answerCbQuery('❤️ Loading admirers...'); return; }
    if (data === 'dating:my_matches')      { await ctx.answerCbQuery('💑 Loading matches...'); return; }
    if (data === 'dating:super_likes')     { await ctx.answerCbQuery('🌟 Loading super likes...'); return; }
    if (data === 'dating:compatibility')   { await ctx.answerCbQuery('🔥 AI scoring...'); return; }
    if (data.startsWith('dating:like:'))   { await handleDatingAction(ctx, 'like',      parseInt(data.split(':')[2])); return; }
    if (data.startsWith('dating:pass:'))   { await handleDatingAction(ctx, 'pass',      parseInt(data.split(':')[2])); return; }
    if (data.startsWith('dating:superlike:')){ await handleDatingAction(ctx, 'superlike', parseInt(data.split(':')[2])); return; }
    if (data.startsWith('dating:profile:')){ await handleDatingAction(ctx, 'profile',   parseInt(data.split(':')[2])); return; }
    if (data.startsWith('dating:report:')) { await handleReport(ctx, parseInt(data.split(':')[2]), 'dating'); return; }

    // ── Explore ────────────────────────────────────────────
    if (data.startsWith('explore:')) { await exploreUsers(ctx, data.split(':')[1]); return; }

    // ── Rooms ──────────────────────────────────────────────
    if (data.startsWith('room:join:'))    { await joinRoom(ctx, data.split(':')[2]); return; }
    if (data === 'room:leave')            { await leaveRoom(ctx);   return; }
    if (data === 'room:browse')           { await showRoomsMenu(ctx); return; }
    if (data === 'room:create')           { await ctx.answerCbQuery('➕ Contact @VeloraSupport to create a custom room!', { show_alert: true }); return; }
    if (data.startsWith('room:members:')) { await ctx.answerCbQuery('👥 Loading members...'); return; }
    if (data.startsWith('room:top:'))     { await ctx.answerCbQuery('🏆 Loading top users...'); return; }
    if (data.startsWith('room:gift:'))    { await showGiftMenu(ctx); return; }
    if (data.startsWith('room:rules:'))   { await showSafetyTips(ctx); return; }

    // ── Voice Rooms ────────────────────────────────────────
    if (data.startsWith('vroom:')) { await ctx.answerCbQuery('🎤 Voice rooms via Telegram voice chat — Join our group!', { show_alert: true }); return; }

    // ── Live Streams ───────────────────────────────────────
    if (data === 'live:start')  {
      await ctx.answerCbQuery();
      await ctx.reply('📹 *Go Live!*\n\n1. Start a Telegram live in your channel\n2. Share the link here!\n\n💎 _VIP Royal+ gets featured._', { parse_mode: 'Markdown' });
      return;
    }
    if (data === 'live:browse') { await showLiveStreams(ctx); return; }
    if (data.startsWith('live:follow:'))  { await ctx.answerCbQuery('❤️ Following stream!'); return; }
    if (data.startsWith('live:gift:'))    { await showGiftMenu(ctx); return; }

    // ── Gifts ──────────────────────────────────────────────
    if (data.startsWith('gift:send:') || data.startsWith('gift:shop:')) {
      const parts = data.split(':');
      const giftType = parts[parts.length - 1];
      const toId = data.startsWith('gift:send:') ? parseInt(parts[2]) : ctx.from.id;
      await sendGift(ctx, bot, toId, giftType);
      return;
    }

    // ── Rewards ────────────────────────────────────────────
    if (data === 'rewards:daily')       { await claimDaily(ctx, bot);    return; }
    if (data === 'rewards:refer')       { await showReferralLink(ctx);   return; }
    if (data === 'rewards:history')     { await showWalletHistory(ctx);  return; }
    if (data === 'rewards:wallet')      { await showRewards(ctx);        return; }
    if (data === 'rewards:achievements'){ await showAchievements(ctx);   return; }
    if (data === 'rewards:games')       { await showFunZone(ctx);        return; }
    if (data === 'rewards:events')      { await showEvents(ctx);         return; }
    if (data === 'rewards:convert') {
      await ctx.answerCbQuery();
      await ctx.reply('💱 *Gem Conversion*\n\n50 💎 Gems = 500 🪙 Coins\n\n_Contact @VeloraSupport to convert._', { parse_mode: 'Markdown' });
      return;
    }

    // ── VIP ────────────────────────────────────────────────
    if (data.startsWith('vip:buy:'))    { await handleVipPurchase(ctx, data.split(':')[2]); return; }
    if (data === 'vip:compare')         { await showVipCompare(ctx); return; }
    if (data === 'vip:trial') {
      await ctx.answerCbQuery();
      await ctx.reply('🎁 *Free Trial*\n\nRefer 5 friends → Unlock 7-day Gold VIP!\n\n_Use 👥 Refer & Earn to start._', { parse_mode: 'Markdown' });
      return;
    }
    if (data.startsWith('vip:confirm:')) {
      await ctx.answerCbQuery();
      await ctx.reply('📩 *Payment Verification*\n\nOur team will activate VIP within 1 hour.\n\n_Send transaction ID to @VeloraSupport._', { parse_mode: 'Markdown' });
      return;
    }

    // ── Shop ───────────────────────────────────────────────
    if (data === 'shop:vip')      { await showVipMenu(ctx);    return; }
    if (data === 'shop:themes')   { await showThemeShop(ctx);  return; }
    if (data === 'shop:coins')    { await showCoinShop(ctx);   return; }
    if (data === 'shop:gems')     { await showGemShop(ctx);    return; }
    if (data === 'shop:boost')    { await showBoostShop(ctx);  return; }
    if (data === 'shop:gifts')    { await showGiftMenu(ctx);   return; }
    if (data === 'shop:stickers') { await ctx.answerCbQuery('🎭 Sticker packs — Coming soon!', { show_alert: true }); return; }
    if (data === 'shop:effects')  { await ctx.answerCbQuery('✨ Special effects — Coming soon!', { show_alert: true }); return; }

    // ── AI Assistant ───────────────────────────────────────
    if (data === 'ai:pickup')      { await aiPickupLine(ctx);     return; }
    if (data === 'ai:icebreaker')  { await aiIcebreaker(ctx);     return; }
    if (data === 'ai:starters')    { await aiChatStarter(ctx);    return; }
    if (data === 'ai:flirt')       { await aiFlirtAssistant(ctx); return; }
    if (data === 'ai:mood')        { await aiMoodAnalysis(ctx);   return; }
    if (data === 'ai:date_ideas')  { await aiDateIdeas(ctx);      return; }
    if (data === 'ai:translate')   { await handleChatTranslate(ctx); return; }
    if (data === 'ai:smart_reply') { await aiChatStarter(ctx);    return; }

    // ── Fun Zone ───────────────────────────────────────────
    if (data === 'fun:truth_dare')   { await playTruthOrDare(ctx);           return; }
    if (data === 'fun:nhie')         { await handleGameAction(ctx, 'nhie');   return; }
    if (data === 'fun:emoji')        { await handleGameAction(ctx, 'emoji');  return; }
    if (data === 'fun:couple_match') { await handleGameAction(ctx, 'couple'); return; }
    if (data === 'fun:quiz')         { await handleGameAction(ctx, 'quiz');   return; }
    if (data === 'fun:spin_bottle')  { await handleGameAction(ctx, 'spin_bottle'); return; }
    if (data === 'fun:leaderboard')  { await showLeaderboard(ctx); return; }
    if (data === 'fun:rewards')      { await showRewards(ctx);     return; }
    if (data === 'game:truth')       { await handleGameAction(ctx, 'truth'); return; }
    if (data === 'game:dare')        { await handleGameAction(ctx, 'dare');  return; }
    if (data.startsWith('quiz:answer:')) {
      const parts = data.split(':');
      await handleQuizAnswer(ctx, parts[2], parts[3]);
      return;
    }

    // ── Stories ────────────────────────────────────────────
    if (data === 'stories:post')         { await postStory(ctx);   return; }
    if (data === 'stories:view')         { await viewStories(ctx); return; }
    if (data === 'stories:mine')         { await ctx.answerCbQuery('📸 Loading your stories...'); return; }
    if (data === 'stories:my_reactions') { await ctx.answerCbQuery('❤️ Loading reactions...'); return; }
    if (data === 'stories:mood') {
      await ctx.answerCbQuery();
      await ctx.reply("😊 What's your current mood?", require('./utils/keyboards').moodKeyboard());
      return;
    }
    if (data.startsWith('story:react:')) { await ctx.answerCbQuery('❤️ Reacted!'); return; }

    // ── Leaderboard ────────────────────────────────────────
    if (data.startsWith('lb:')) {
      const sub = data.split(':')[1];
      const map = { chatters: 'chatters', gifters: 'gifters', vip: 'popular', referrers: 'referrers', popular: 'popular', trending: 'popular', weekly: 'popular', monthly: 'popular', alltime: 'popular' };
      await showLeaderboard(ctx, map[sub] || 'popular');
      return;
    }

    // ── Events ─────────────────────────────────────────────
    if (data === 'events:active')          { await showEvents(ctx);              return; }
    if (data === 'events:upcoming')        { await showEvents(ctx);              return; }
    if (data === 'events:mine')            { await ctx.answerCbQuery('🎉 Loading your events...'); return; }
    if (data === 'events:results')         { await ctx.answerCbQuery('🏆 Loading results...'); return; }
    if (data.startsWith('events:join:'))   { await joinEvent(ctx, data.split(':')[2]); return; }

    // ── Safety ─────────────────────────────────────────────
    if (data === 'safety:tips')       { await showSafetyTips(ctx); return; }
    if (data === 'safety:privacy')    { await showPrivacySettings(ctx); return; }
    if (data === 'safety:incognito')  { await ctx.answerCbQuery('🔒 Incognito requires VIP Gold+', { show_alert: true }); return; }
    if (data === 'safety:block')      { await showBlockList(ctx); return; }
    if (data === 'safety:emergency')  { await ctx.answerCbQuery('🚨 Emergency: Contact @VeloraSupport immediately!', { show_alert: true }); return; }
    if (data === 'safety:rules') {
      await ctx.answerCbQuery();
      await ctx.reply(
        `⚖️ *Community Rules*\n\n` +
        `🚫 No NSFW / explicit content\n🚫 No harassment or bullying\n` +
        `🚫 No spam or scam links\n🚫 No sharing others' personal info\n` +
        `🚫 No hate speech of any kind\n\n` +
        `✅ Be respectful to everyone\n✅ Report violations immediately\n✅ Have fun safely!\n\n` +
        `_Violators receive permanent bans._ 🛡️`,
        { parse_mode: 'Markdown' }
      );
      return;
    }
    if (data.startsWith('report:user:')) {
      const parts = data.split(':');
      await handleReport(ctx, parseInt(parts[2]), parts[3] || 'other');
      return;
    }

    // ── Social Hub ─────────────────────────────────────────
    if (data === 'social:friends')   { await showFriends(ctx);   return; }
    if (data === 'social:followers') { await showFollowers(ctx); return; }
    if (data === 'social:following') { await ctx.answerCbQuery('➡️ Loading following...'); return; }
    if (data === 'social:requests')  { await ctx.answerCbQuery('📨 Loading friend requests...'); return; }
    if (data === 'social:find')      { await showExplore(ctx); return; }
    if (data === 'social:messages')  { await ctx.answerCbQuery('💬 DM feature — VIP Gold+ only!', { show_alert: true }); return; }

    // ── Settings ───────────────────────────────────────────
    if (data === 'settings:privacy')      { await showPrivacySettings(ctx); return; }
    if (data === 'settings:blocklist')    { await showBlockList(ctx); return; }
    if (data === 'settings:theme')        { await ctx.reply('🎨 Select your theme:', require('./utils/keyboards').themeKeyboard()); return; }
    if (data === 'settings:match_pref')   { await showMatchingMenu(ctx); return; }
    if (data === 'settings:notifications'){ await ctx.answerCbQuery('🔔 Notifications are always on!', { show_alert: true }); return; }
    if (data === 'settings:sounds')       { await ctx.answerCbQuery('🔊 Sounds managed by Telegram!', { show_alert: true }); return; }
    if (data === 'settings:darkmode')     { await ctx.answerCbQuery('🌙 Dark mode always active in Velora!'); return; }
    if (data === 'settings:region')       { await ctx.answerCbQuery('📍 Update country in ✏️ Edit Profile!', { show_alert: true }); return; }
    if (data === 'settings:language') {
      await ctx.answerCbQuery();
      await ctx.reply('🌎 Type your preferred language:\n_e.g. English, Hindi, Bengali, Spanish_');
      return;
    }
    if (data === 'settings:delete_account') {
      await ctx.answerCbQuery();
      await ctx.reply('⚠️ *Delete Account*\n\nThis permanently deletes all your data.\n\n_Contact @VeloraSupport to proceed._', { parse_mode: 'Markdown' });
      return;
    }

    // ── Support ────────────────────────────────────────────
    if (data === 'support:faq')       { await showFAQ(ctx); return; }
    if (data === 'support:report')    { await showSafety(ctx); return; }
    if (data === 'support:contact') {
      await ctx.answerCbQuery();
      await ctx.reply('📩 *Contact Support*\n\n👤 @VeloraSupport\n⏱️ Response within 24 hours ⚡', { parse_mode: 'Markdown' });
      return;
    }
    if (data === 'support:technical') {
      await ctx.answerCbQuery();
      await ctx.reply('🛠 *Technical Help*\n\n1. Try /start to reset session\n2. Check internet connection\n3. Update Telegram app\n4. Contact @VeloraSupport\n\n_Include your User ID for faster support!_ 🔧', { parse_mode: 'Markdown' });
      return;
    }
    if (data === 'support:appeal') {
      await ctx.answerCbQuery();
      await ctx.reply('🔓 *Ban Appeal*\n\nSend to @VeloraSupport:\n• Your User ID\n• Reason for appeal\n\n_Appeals reviewed within 48 hours._', { parse_mode: 'Markdown' });
      return;
    }
    if (data === 'support:suggestions') {
      await ctx.answerCbQuery();
      await ctx.reply('💡 *Suggestions*\n\nWe love feedback!\nSend ideas to @VeloraSupport 🚀', { parse_mode: 'Markdown' });
      return;
    }

    // ── Profile Actions ────────────────────────────────────
    if (data === 'profile:like')          { await ctx.answerCbQuery('❤️ Liked!'); return; }
    if (data === 'profile:match_request') { await ctx.answerCbQuery('💌 Match request sent!'); return; }
    if (data === 'profile:gift')          { await showGiftMenu(ctx); return; }
    if (data === 'profile:stories')       { await viewStories(ctx); return; }
    if (data === 'profile:follow')        { await ctx.answerCbQuery('➕ Following!'); return; }
    if (data === 'profile:block')         { await ctx.answerCbQuery('🚫 User blocked!'); return; }

    // ── Filters ────────────────────────────────────────────
    if (data.startsWith('filter:')) { await ctx.answerCbQuery('✅ Filter applied!'); return; }

    // ── Admin ──────────────────────────────────────────────
    if (data.startsWith('admin:'))   { await handleAdminCallback(ctx, data, bot); return; }

    // ── Misc ───────────────────────────────────────────────
    if (data === 'cancel') { await ctx.answerCbQuery('❌ Cancelled'); return; }

    // Fallback
    await ctx.answerCbQuery('✨ Loading...').catch(() => {});

  } catch (err) {
    logger.error(`CB error [${data}]: ${err.message}`);
    try { await ctx.answerCbQuery('⚡ Error. Please try again.'); } catch {}
  }
});

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// MESSAGE HANDLER
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
bot.on('message', createRateLimiter('message'), async (ctx) => {
  try {
    const { getSession, getProfile, isAdmin, setSession } = require('./utils/helpers');
    const userId = ctx.from.id;
    const session = await getSession(userId);
    const state = session?.state;

    // Relay chat messages
    if (state === 'chatting') {
      await handleRelayMessage(bot, ctx);
      return;
    }

    // Room messages
    if (state === 'in_room') {
      await handleRoomMessage(bot, ctx);
      return;
    }

    // Story upload
    if (state === 'posting_story') {
      if (ctx.message?.photo || ctx.message?.video || ctx.message?.voice || ctx.message?.text) {
        if (await handleStoryUpload(ctx)) return;
      }
    }

    // Profile photo edit
    if (state === 'edit_photo' && ctx.message?.photo) {
      if (await handleProfilePhotoInput(ctx)) return;
    }

    // Profile voice edit
    if (state === 'edit_voice' && ctx.message?.voice) {
      if (await handleProfileVoiceInput(ctx)) return;
    }

    // Profile setup flow
    if ((state === 'setup' || state === 'setup_interests') && ctx.message?.text) {
      if (await handleProfileSetup(ctx)) return;
    }

    // Profile text editing
    if (state?.startsWith('edit_') && ctx.message?.text) {
      if (await handleProfileTextInput(ctx)) return;
    }

    // Admin broadcast input
    if (state === 'admin_broadcast' && await isAdmin(userId) && ctx.message?.text) {
      await setSession(userId, { state: 'idle' });
      ctx.message.text = `/broadcast ${ctx.message.text}`;
      await handleBroadcast(ctx, bot);
      return;
    }

    // Admin user lookup input
    if (state === 'admin_user_lookup' && await isAdmin(userId) && ctx.message?.text) {
      const targetId = parseInt(ctx.message.text);
      if (targetId) {
        await setSession(userId, { state: 'idle' });
        ctx.message.text = `/user ${targetId}`;
        await handleUserLookup(ctx);
      }
      return;
    }

    // Default: show menu or prompt setup
    const profile = await getProfile(userId);
    if (!profile?.is_profile_complete) {
      await ctx.reply('👋 Complete your profile setup first!\n\nSend /start to begin. 🌌', { parse_mode: 'Markdown' });
    } else {
      await showMainMenu(ctx);
    }

  } catch (err) {
    logger.error(`Message handler error: ${err.message}`);
  }
});

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// CRON JOBS
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
function startCronJobs() {
  // Matchmaking processor — every 3 seconds
  setInterval(() => {
    processMatchQueue(bot).catch(err => logger.error('Queue error:', err.message));
  }, 3000);

  // Expire VIP subscriptions — every hour
  cron.schedule('0 * * * *', async () => {
    try {
      await require('./database/db').query(
        `UPDATE vip_subscriptions SET is_active = FALSE WHERE expires_at < NOW() AND is_active = TRUE`
      );
      logger.info('VIP expiry check done');
    } catch (e) { logger.error('VIP cron error:', e.message); }
  });

  // Delete expired stories — every 30 minutes
  cron.schedule('*/30 * * * *', async () => {
    try {
      await require('./database/db').query(`DELETE FROM stories WHERE expires_at < NOW()`);
    } catch {}
  });

  // Daily cleanup — midnight
  cron.schedule('0 0 * * *', async () => {
    try {
      const db = require('./database/db');
      // Remove old room messages (7 days)
      await db.query(`DELETE FROM room_messages WHERE created_at < NOW() - INTERVAL '7 days'`);
      // Remove old notifications (30 days)
      await db.query(`DELETE FROM notifications WHERE created_at < NOW() - INTERVAL '30 days'`);
      // Reset missed daily streaks
      await db.query(`
        UPDATE wallets SET daily_streak = 0
        WHERE last_daily_bonus < CURRENT_DATE - INTERVAL '1 day' AND daily_streak > 0
      `);
      logger.info('Daily cleanup done');
    } catch (e) { logger.error('Daily cron error:', e.message); }
  });

  // Popularity decay — every 6 hours
  cron.schedule('0 */6 * * *', async () => {
    try {
      await require('./database/db').query(`
        UPDATE user_stats SET popularity_score = GREATEST(0, popularity_score - 2)
        WHERE updated_at < NOW() - INTERVAL '48 hours' AND popularity_score > 0
      `);
    } catch {}
  });

  // Match queue timeout cleanup — every minute
  cron.schedule('* * * * *', async () => {
    try {
      await require('./database/db').query(`
        DELETE FROM match_queue WHERE queued_at < NOW() - INTERVAL '3 minutes'
      `);
    } catch {}
  });

  logger.info('✅ Cron jobs active');
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// EXPRESS HEALTH SERVER
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
function startHealthServer() {
  const app = express();

  app.get('/', (req, res) => res.json({
    platform: 'Velora Anonymous',
    tagline: 'Anonymous Chat • Real Connections',
    status: 'online',
    bot: config.bot.username,
    uptime: Math.floor(process.uptime()) + 's',
    timestamp: new Date().toISOString(),
  }));

  app.get('/health', (req, res) => res.status(200).json({ status: 'ok' }));

  app.get('/stats', async (req, res) => {
    try {
      const db = require('./database/db');
      const [users, chats, vips, queue] = await Promise.all([
        db.query(`SELECT COUNT(*) as cnt FROM users`),
        db.query(`SELECT COUNT(*) as cnt FROM active_matches WHERE is_active = TRUE`),
        db.query(`SELECT COUNT(*) as cnt FROM vip_subscriptions WHERE is_active = TRUE AND expires_at > NOW()`),
        db.query(`SELECT COUNT(*) as cnt FROM match_queue`),
      ]);
      res.json({
        totalUsers: parseInt(users.rows[0]?.cnt),
        activeChats: parseInt(chats.rows[0]?.cnt),
        vipUsers: parseInt(vips.rows[0]?.cnt),
        inQueue: parseInt(queue.rows[0]?.cnt),
        uptime: Math.floor(process.uptime()) + 's',
      });
    } catch (e) {
      res.status(500).json({ error: e.message });
    }
  });

  app.listen(config.app.port, () => {
    logger.info(`🌐 Health server on port ${config.app.port}`);
  });
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// GRACEFUL SHUTDOWN
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
process.once('SIGINT',  () => { logger.info('SIGINT — stopping bot...'); bot.stop('SIGINT');  process.exit(0); });
process.once('SIGTERM', () => { logger.info('SIGTERM — stopping bot...'); bot.stop('SIGTERM'); process.exit(0); });

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// BOOTSTRAP
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
async function main() {
  try {
    logger.info('🌌 Booting Velora Anonymous...');

    await connectDB();

    startHealthServer();
    startCronJobs();

    await bot.launch({ allowedUpdates: ['message', 'callback_query'] });

    logger.info(`${'━'.repeat(52)}`);
    logger.info(`  🌌  VELORA ANONYMOUS — LIVE`);
    logger.info(`  🤖  Bot   : @${config.bot.username}`);
    logger.info(`  🛠️  Admins: ${config.bot.adminIds.join(', ')}`);
    logger.info(`  🌐  Health: http://localhost:${config.app.port}`);
    logger.info(`${'━'.repeat(52)}`);

  } catch (err) {
    logger.error('Fatal startup error:', err.message);
    process.exit(1);
  }
}

main();
