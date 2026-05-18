'use strict';
const { Markup } = require('telegraf');

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━
// MAIN MENU
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━
const mainMenuKeyboard = () => Markup.inlineKeyboard([
  [
    Markup.button.callback('🔍 Start Matching', 'menu:matching'),
    Markup.button.callback('❤️ Dating Hub', 'menu:dating'),
  ],
  [
    Markup.button.callback('👤 My Profile', 'menu:profile'),
    Markup.button.callback('🌍 Explore Users', 'menu:explore'),
  ],
  [
    Markup.button.callback('💬 Anonymous Rooms', 'menu:rooms'),
    Markup.button.callback('🎤 Voice Rooms', 'menu:voice_rooms'),
  ],
  [
    Markup.button.callback('📹 Live Streams', 'menu:livestreams'),
    Markup.button.callback('❤️ Social Hub', 'menu:social'),
  ],
  [
    Markup.button.callback('💎 VIP Membership', 'menu:vip'),
    Markup.button.callback('🪙 Rewards Center', 'menu:rewards'),
  ],
  [
    Markup.button.callback('🛒 Premium Shop', 'menu:shop'),
    Markup.button.callback('🧠 AI Assistant', 'menu:ai'),
  ],
  [
    Markup.button.callback('🎮 Fun Zone', 'menu:funzone'),
    Markup.button.callback('📸 Stories', 'menu:stories'),
  ],
  [
    Markup.button.callback('📜 Chat History', 'menu:history'),
    Markup.button.callback('🏆 Leaderboards', 'menu:leaderboard'),
  ],
  [
    Markup.button.callback('📆 Events', 'menu:events'),
    Markup.button.callback('🏅 Achievements', 'menu:achievements'),
  ],
  [
    Markup.button.callback('📊 My Stats', 'menu:stats'),
    Markup.button.callback('🎁 Gift Center', 'menu:gifts'),
  ],
  [
    Markup.button.callback('⚙ Settings', 'menu:settings'),
    Markup.button.callback('🛡 Safety Center', 'menu:safety'),
  ],
  [
    Markup.button.callback('📞 Support', 'menu:support'),
    Markup.button.callback('👥 Refer & Earn', 'menu:referral'),
  ],
]);

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━
// MATCHING
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━
const matchingKeyboard = () => Markup.inlineKeyboard([
  [
    Markup.button.callback('👦 Boys', 'match:gender:male'),
    Markup.button.callback('👧 Girls', 'match:gender:female'),
    Markup.button.callback('❤️ Both', 'match:gender:both'),
  ],
  [
    Markup.button.callback('🌍 Random', 'match:type:random'),
    Markup.button.callback('💎 VIP Users', 'match:type:vip'),
    Markup.button.callback('📍 Nearby', 'match:type:nearby'),
  ],
  [
    Markup.button.callback('🎵 Music Lovers', 'match:interest:music'),
    Markup.button.callback('🎮 Gamers', 'match:interest:gaming'),
  ],
  [
    Markup.button.callback('💬 Voice Match', 'match:type:voice'),
    Markup.button.callback('📹 Video Match', 'match:type:video'),
  ],
  [
    Markup.button.callback('⚙️ Advanced Filters', 'match:filters'),
    Markup.button.callback('🔙 Back', 'menu:main'),
  ],
]);

const matchFiltersKeyboard = () => Markup.inlineKeyboard([
  [
    Markup.button.callback('🔞 Age: 18-25', 'filter:age:18-25'),
    Markup.button.callback('🔞 Age: 25-35', 'filter:age:25-35'),
    Markup.button.callback('🔞 Age: Any', 'filter:age:any'),
  ],
  [
    Markup.button.callback('🌍 Any Country', 'filter:country:any'),
    Markup.button.callback('🇮🇳 India', 'filter:country:india'),
    Markup.button.callback('🌎 Global', 'filter:country:global'),
  ],
  [
    Markup.button.callback('✅ Verified Only', 'filter:verified:true'),
    Markup.button.callback('🟢 Online Only', 'filter:online:true'),
  ],
  [
    Markup.button.callback('✅ Apply Filters', 'match:start:filtered'),
    Markup.button.callback('🔙 Back', 'menu:matching'),
  ],
]);

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━
// ACTIVE CHAT
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━
const activeChatKeyboard = () => Markup.inlineKeyboard([
  [
    Markup.button.callback('⏭ Next Match', 'chat:next'),
    Markup.button.callback('❌ Disconnect', 'chat:disconnect'),
  ],
  [
    Markup.button.callback('❤️ Add Friend', 'chat:add_friend'),
    Markup.button.callback('🎁 Send Gift', 'chat:gift'),
  ],
  [
    Markup.button.callback('📌 Save Chat', 'chat:save'),
    Markup.button.callback('🌐 Translate', 'chat:translate'),
  ],
  [
    Markup.button.callback('🎙 Voice Call', 'chat:voice_call'),
    Markup.button.callback('📹 Video Request', 'chat:video_request'),
  ],
  [
    Markup.button.callback('🧠 AI Suggest', 'chat:ai_suggest'),
    Markup.button.callback('⚠ Report', 'chat:report'),
  ],
]);

const chatSearchKeyboard = () => Markup.inlineKeyboard([
  [Markup.button.callback('❌ Cancel Search', 'match:cancel')],
]);

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━
// PROFILE
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━
const profileKeyboard = (isOwn = true) => {
  if (isOwn) {
    return Markup.inlineKeyboard([
      [
        Markup.button.callback('✏️ Edit Profile', 'profile:edit'),
        Markup.button.callback('📊 My Stats', 'menu:stats'),
      ],
      [
        Markup.button.callback('🏅 Achievements', 'menu:achievements'),
        Markup.button.callback('📸 My Stories', 'stories:mine'),
      ],
      [
        Markup.button.callback('👥 Friends', 'social:friends'),
        Markup.button.callback('👣 Followers', 'social:followers'),
      ],
      [
        Markup.button.callback('🎁 Gift History', 'gifts:history'),
        Markup.button.callback('💎 Get VIP', 'menu:vip'),
      ],
      [Markup.button.callback('🔙 Main Menu', 'menu:main')],
    ]);
  }
  return Markup.inlineKeyboard([
    [
      Markup.button.callback('❤️ Like', 'profile:like'),
      Markup.button.callback('💌 Match Request', 'profile:match_request'),
    ],
    [
      Markup.button.callback('🎁 Gift', 'profile:gift'),
      Markup.button.callback('👀 Stories', 'profile:stories'),
    ],
    [
      Markup.button.callback('➕ Follow', 'profile:follow'),
      Markup.button.callback('🚫 Block', 'profile:block'),
    ],
    [Markup.button.callback('🔙 Back', 'menu:explore')],
  ]);
};

const profileEditKeyboard = () => Markup.inlineKeyboard([
  [
    Markup.button.callback('📝 Name', 'edit:name'),
    Markup.button.callback('🎂 Age', 'edit:age'),
  ],
  [
    Markup.button.callback('⚧ Gender', 'edit:gender'),
    Markup.button.callback('📍 Country', 'edit:country'),
  ],
  [
    Markup.button.callback('💬 Bio', 'edit:bio'),
    Markup.button.callback('🎯 Interests', 'edit:interests'),
  ],
  [
    Markup.button.callback('😊 Mood', 'edit:mood'),
    Markup.button.callback('💑 Status', 'edit:relationship_status'),
  ],
  [
    Markup.button.callback('🖼 Profile Photo', 'edit:photo'),
    Markup.button.callback('🎤 Voice Intro', 'edit:voice_intro'),
  ],
  [
    Markup.button.callback('🌎 Language', 'edit:language'),
    Markup.button.callback('🎨 Theme', 'edit:theme'),
  ],
  [Markup.button.callback('🔙 Back', 'menu:profile')],
]);

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━
// DATING HUB
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━
const datingCardKeyboard = (targetId) => Markup.inlineKeyboard([
  [
    Markup.button.callback('❤️ Like', `dating:like:${targetId}`),
    Markup.button.callback('💔 Pass', `dating:pass:${targetId}`),
  ],
  [
    Markup.button.callback('🌟 Super Like', `dating:superlike:${targetId}`),
    Markup.button.callback('💌 Match Request', `dating:request:${targetId}`),
  ],
  [
    Markup.button.callback('👤 View Profile', `dating:profile:${targetId}`),
    Markup.button.callback('🚫 Report', `dating:report:${targetId}`),
  ],
  [Markup.button.callback('🔙 Back', 'menu:dating')],
]);

const datingMenuKeyboard = () => Markup.inlineKeyboard([
  [
    Markup.button.callback('💘 Find Matches', 'dating:browse'),
    Markup.button.callback('💌 Match Requests', 'dating:requests'),
  ],
  [
    Markup.button.callback('❤️ Liked Me', 'dating:liked_me'),
    Markup.button.callback('💑 My Matches', 'dating:my_matches'),
  ],
  [
    Markup.button.callback('🌟 Super Likes', 'dating:super_likes'),
    Markup.button.callback('🔥 Compatibility', 'dating:compatibility'),
  ],
  [Markup.button.callback('🔙 Main Menu', 'menu:main')],
]);

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━
// EXPLORE
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━
const exploreKeyboard = () => Markup.inlineKeyboard([
  [
    Markup.button.callback('🌍 Global', 'explore:global'),
    Markup.button.callback('📍 Nearby', 'explore:nearby'),
  ],
  [
    Markup.button.callback('🔥 Trending', 'explore:trending'),
    Markup.button.callback('💎 VIP Users', 'explore:vip'),
  ],
  [
    Markup.button.callback('✅ Verified', 'explore:verified'),
    Markup.button.callback('🟢 Online Now', 'explore:online'),
  ],
  [
    Markup.button.callback('🎵 Music Lovers', 'explore:music'),
    Markup.button.callback('🎮 Gamers', 'explore:gamers'),
  ],
  [Markup.button.callback('🔙 Main Menu', 'menu:main')],
]);

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━
// ROOMS
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━
const roomsMenuKeyboard = () => Markup.inlineKeyboard([
  [
    Markup.button.callback('❤️ Dating Room', 'room:join:dating'),
    Markup.button.callback('🎮 Gaming Room', 'room:join:gaming'),
  ],
  [
    Markup.button.callback('🎵 Music Room', 'room:join:music'),
    Markup.button.callback('😂 Fun Room', 'room:join:fun'),
  ],
  [Markup.button.callback('🌙 Late Night Chat', 'room:join:night')],
  [
    Markup.button.callback('➕ Create Room', 'room:create'),
    Markup.button.callback('🔍 Browse Rooms', 'room:browse'),
  ],
  [Markup.button.callback('🔙 Main Menu', 'menu:main')],
]);

const inRoomKeyboard = (roomId) => Markup.inlineKeyboard([
  [
    Markup.button.callback('👥 Members', `room:members:${roomId}`),
    Markup.button.callback('🏆 Top Users', `room:top:${roomId}`),
  ],
  [
    Markup.button.callback('🎁 Send Gift', `room:gift:${roomId}`),
    Markup.button.callback('🔊 Rules', `room:rules:${roomId}`),
  ],
  [
    Markup.button.callback('🚪 Leave Room', 'room:leave'),
    Markup.button.callback('🏠 Main Menu', 'menu:main'),
  ],
]);

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━
// VIP
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━
const vipMenuKeyboard = () => Markup.inlineKeyboard([
  [Markup.button.callback('💠 Silver VIP — ₹199/mo', 'vip:buy:silver')],
  [Markup.button.callback('🔥 Gold VIP — ₹499/mo', 'vip:buy:gold')],
  [Markup.button.callback('👑 Royal VIP — ₹999/mo', 'vip:buy:royal')],
  [Markup.button.callback('🌌 Supreme VIP — ₹1999/mo', 'vip:buy:supreme')],
  [
    Markup.button.callback('✨ Compare Plans', 'vip:compare'),
    Markup.button.callback('🎁 Try Free Trial', 'vip:trial'),
  ],
  [Markup.button.callback('🔙 Main Menu', 'menu:main')],
]);

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━
// SHOP
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━
const shopKeyboard = () => Markup.inlineKeyboard([
  [
    Markup.button.callback('💎 VIP Plans', 'shop:vip'),
    Markup.button.callback('🎨 Themes', 'shop:themes'),
  ],
  [
    Markup.button.callback('😄 Sticker Packs', 'shop:stickers'),
    Markup.button.callback('✨ Special Effects', 'shop:effects'),
  ],
  [
    Markup.button.callback('🚀 Profile Boost', 'shop:boost'),
    Markup.button.callback('🎁 Gift Bundles', 'shop:gifts'),
  ],
  [
    Markup.button.callback('🪙 Buy Coins', 'shop:coins'),
    Markup.button.callback('💎 Buy Gems', 'shop:gems'),
  ],
  [Markup.button.callback('🔙 Main Menu', 'menu:main')],
]);

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━
// GIFTS
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━
const giftKeyboard = (targetId = null) => {
  const prefix = targetId ? `gift:send:${targetId}` : 'gift:shop';
  return Markup.inlineKeyboard([
    [
      Markup.button.callback('🌹 Rose (10🪙)', `${prefix}:rose`),
      Markup.button.callback('🧸 Teddy (20🪙)', `${prefix}:teddy`),
    ],
    [
      Markup.button.callback('🍫 Chocolate (15🪙)', `${prefix}:chocolate`),
      Markup.button.callback('💎 Diamond (50🪙)', `${prefix}:diamond`),
    ],
    [
      Markup.button.callback('👑 Crown (100🪙)', `${prefix}:crown`),
      Markup.button.callback('🚗 Luxury Car (200🪙)', `${prefix}:car`),
    ],
    [
      Markup.button.callback('✈️ Private Jet (500🪙)', `${prefix}:jet`),
      Markup.button.callback('🌌 Galaxy (1000🪙)', `${prefix}:galaxy`),
    ],
    [Markup.button.callback('🔙 Back', 'menu:main')],
  ]);
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━
// REWARDS
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━
const rewardsKeyboard = () => Markup.inlineKeyboard([
  [
    Markup.button.callback('🎁 Daily Bonus', 'rewards:daily'),
    Markup.button.callback('👥 Refer & Earn', 'rewards:refer'),
  ],
  [
    Markup.button.callback('🏆 Claim Achievement', 'rewards:achievements'),
    Markup.button.callback('🎮 Game Rewards', 'rewards:games'),
  ],
  [
    Markup.button.callback('📆 Event Rewards', 'rewards:events'),
    Markup.button.callback('🪙 Coin History', 'rewards:history'),
  ],
  [
    Markup.button.callback('💰 My Wallet', 'rewards:wallet'),
    Markup.button.callback('💱 Convert Gems', 'rewards:convert'),
  ],
  [Markup.button.callback('🔙 Main Menu', 'menu:main')],
]);

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━
// LEADERBOARD
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━
const leaderboardKeyboard = () => Markup.inlineKeyboard([
  [
    Markup.button.callback('💬 Top Chatters', 'lb:chatters'),
    Markup.button.callback('🎁 Top Gifters', 'lb:gifters'),
  ],
  [
    Markup.button.callback('💎 Top VIP', 'lb:vip'),
    Markup.button.callback('👥 Top Referrers', 'lb:referrers'),
  ],
  [
    Markup.button.callback('⭐ Most Popular', 'lb:popular'),
    Markup.button.callback('🔥 Trending', 'lb:trending'),
  ],
  [
    Markup.button.callback('📅 Weekly', 'lb:weekly'),
    Markup.button.callback('📆 Monthly', 'lb:monthly'),
    Markup.button.callback('🏆 All Time', 'lb:alltime'),
  ],
  [Markup.button.callback('🔙 Main Menu', 'menu:main')],
]);

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━
// SETTINGS
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━
const settingsKeyboard = () => Markup.inlineKeyboard([
  [
    Markup.button.callback('🌎 Language', 'settings:language'),
    Markup.button.callback('🎨 Theme', 'settings:theme'),
  ],
  [
    Markup.button.callback('🔔 Notifications', 'settings:notifications'),
    Markup.button.callback('🔐 Privacy', 'settings:privacy'),
  ],
  [
    Markup.button.callback('⚧ Match Preferences', 'settings:match_pref'),
    Markup.button.callback('📍 Region', 'settings:region'),
  ],
  [
    Markup.button.callback('🔊 Sounds', 'settings:sounds'),
    Markup.button.callback('🌙 Dark Mode', 'settings:darkmode'),
  ],
  [
    Markup.button.callback('🚫 Block List', 'settings:blocklist'),
    Markup.button.callback('🗑 Delete Account', 'settings:delete_account'),
  ],
  [Markup.button.callback('🔙 Main Menu', 'menu:main')],
]);

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━
// STORIES
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━
const storiesKeyboard = () => Markup.inlineKeyboard([
  [
    Markup.button.callback('📸 Post Story', 'stories:post'),
    Markup.button.callback('👀 View Stories', 'stories:view'),
  ],
  [
    Markup.button.callback('❤️ My Reactions', 'stories:my_reactions'),
    Markup.button.callback('😊 Mood Update', 'stories:mood'),
  ],
  [Markup.button.callback('🔙 Main Menu', 'menu:main')],
]);

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━
// AI ASSISTANT
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━
const aiAssistantKeyboard = () => Markup.inlineKeyboard([
  [
    Markup.button.callback('💌 Pickup Lines', 'ai:pickup'),
    Markup.button.callback('🧊 Icebreakers', 'ai:icebreaker'),
  ],
  [
    Markup.button.callback('💬 Chat Starters', 'ai:starters'),
    Markup.button.callback('💕 Flirt Assistant', 'ai:flirt'),
  ],
  [
    Markup.button.callback('😊 Mood Analyzer', 'ai:mood'),
    Markup.button.callback('🌐 Auto Translate', 'ai:translate'),
  ],
  [
    Markup.button.callback('🤖 Smart Replies', 'ai:smart_reply'),
    Markup.button.callback('💡 Date Ideas', 'ai:date_ideas'),
  ],
  [Markup.button.callback('🔙 Main Menu', 'menu:main')],
]);

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━
// FUN ZONE
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━
const funZoneKeyboard = () => Markup.inlineKeyboard([
  [
    Markup.button.callback('🎲 Truth or Dare', 'fun:truth_dare'),
    Markup.button.callback('🙅 Never Have I Ever', 'fun:nhie'),
  ],
  [
    Markup.button.callback('😸 Emoji Challenge', 'fun:emoji'),
    Markup.button.callback('💑 Couple Match', 'fun:couple_match'),
  ],
  [
    Markup.button.callback('❓ Quiz Battle', 'fun:quiz'),
    Markup.button.callback('🍾 Spin the Bottle', 'fun:spin_bottle'),
  ],
  [
    Markup.button.callback('🏆 Leaderboard', 'fun:leaderboard'),
    Markup.button.callback('🎁 Fun Rewards', 'fun:rewards'),
  ],
  [Markup.button.callback('🔙 Main Menu', 'menu:main')],
]);

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━
// VOICE ROOMS
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━
const voiceRoomsKeyboard = () => Markup.inlineKeyboard([
  [
    Markup.button.callback('🎵 Music Room', 'vroom:music'),
    Markup.button.callback('❤️ Dating Room', 'vroom:dating'),
  ],
  [
    Markup.button.callback('😂 Fun Room', 'vroom:fun'),
    Markup.button.callback('🌙 Night Room', 'vroom:night'),
  ],
  [
    Markup.button.callback('🎮 Gamer Room', 'vroom:gaming'),
    Markup.button.callback('📰 News Talk', 'vroom:news'),
  ],
  [
    Markup.button.callback('➕ Create Room', 'vroom:create'),
    Markup.button.callback('🔍 Browse Rooms', 'vroom:browse'),
  ],
  [Markup.button.callback('🔙 Main Menu', 'menu:main')],
]);

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━
// SUPPORT
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━
const supportKeyboard = () => Markup.inlineKeyboard([
  [
    Markup.button.callback('❓ FAQ', 'support:faq'),
    Markup.button.callback('📩 Contact Support', 'support:contact'),
  ],
  [
    Markup.button.callback('⚠ Report User', 'support:report'),
    Markup.button.callback('🛠 Technical Help', 'support:technical'),
  ],
  [
    Markup.button.callback('🔓 Unban Appeal', 'support:appeal'),
    Markup.button.callback('💡 Suggestions', 'support:suggestions'),
  ],
  [Markup.button.callback('🔙 Main Menu', 'menu:main')],
]);

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━
// EVENTS
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━
const eventsKeyboard = () => Markup.inlineKeyboard([
  [
    Markup.button.callback('🔥 Active Events', 'events:active'),
    Markup.button.callback('📅 Upcoming', 'events:upcoming'),
  ],
  [
    Markup.button.callback('🎉 My Events', 'events:mine'),
    Markup.button.callback('🏆 Event Results', 'events:results'),
  ],
  [Markup.button.callback('🔙 Main Menu', 'menu:main')],
]);

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━
// SAFETY
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━
const safetyKeyboard = () => Markup.inlineKeyboard([
  [
    Markup.button.callback('🚨 Emergency Report', 'safety:emergency'),
    Markup.button.callback('🚫 Block User', 'safety:block'),
  ],
  [
    Markup.button.callback('🛡 Privacy Guard', 'safety:privacy'),
    Markup.button.callback('📋 Safety Tips', 'safety:tips'),
  ],
  [
    Markup.button.callback('⚖️ Community Rules', 'safety:rules'),
    Markup.button.callback('🔒 Incognito Mode', 'safety:incognito'),
  ],
  [Markup.button.callback('🔙 Main Menu', 'menu:main')],
]);

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━
// SOCIAL HUB
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━
const socialHubKeyboard = () => Markup.inlineKeyboard([
  [
    Markup.button.callback('👥 My Friends', 'social:friends'),
    Markup.button.callback('👣 Followers', 'social:followers'),
  ],
  [
    Markup.button.callback('➡️ Following', 'social:following'),
    Markup.button.callback('📨 Friend Requests', 'social:requests'),
  ],
  [
    Markup.button.callback('🔍 Find Friends', 'social:find'),
    Markup.button.callback('💌 Messages', 'social:messages'),
  ],
  [Markup.button.callback('🔙 Main Menu', 'menu:main')],
]);

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━
// ADMIN PANEL
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━
const adminPanelKeyboard = () => Markup.inlineKeyboard([
  [
    Markup.button.callback('📊 Dashboard', 'admin:dashboard'),
    Markup.button.callback('📢 Broadcast', 'admin:broadcast'),
  ],
  [
    Markup.button.callback('👤 User Lookup', 'admin:user_lookup'),
    Markup.button.callback('🚫 Ban User', 'admin:ban'),
  ],
  [
    Markup.button.callback('🔇 Mute User', 'admin:mute'),
    Markup.button.callback('💎 Grant VIP', 'admin:grant_vip'),
  ],
  [
    Markup.button.callback('🪙 Edit Coins', 'admin:coins'),
    Markup.button.callback('💎 Edit Gems', 'admin:gems'),
  ],
  [
    Markup.button.callback('⚠️ Reports Queue', 'admin:reports'),
    Markup.button.callback('📆 Manage Events', 'admin:events'),
  ],
  [
    Markup.button.callback('📈 Analytics', 'admin:analytics'),
    Markup.button.callback('💰 Revenue', 'admin:revenue'),
  ],
  [
    Markup.button.callback('🛡 Moderation', 'admin:moderation'),
    Markup.button.callback('🔄 System', 'admin:system'),
  ],
]);

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━
// GENDER SELECTION
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━
const genderKeyboard = () => Markup.inlineKeyboard([
  [
    Markup.button.callback('👦 Male', 'setup:gender:male'),
    Markup.button.callback('👧 Female', 'setup:gender:female'),
  ],
  [
    Markup.button.callback('🌈 Non-binary', 'setup:gender:nonbinary'),
    Markup.button.callback('🤫 Prefer not to say', 'setup:gender:private'),
  ],
]);

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━
// RELATIONSHIP STATUS
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━
const relationshipKeyboard = () => Markup.inlineKeyboard([
  [
    Markup.button.callback('💚 Single', 'setup:status:Single'),
    Markup.button.callback('❤️ In Relationship', 'setup:status:In Relationship'),
  ],
  [
    Markup.button.callback('🔍 Looking for Friends', 'setup:status:Looking for Friends'),
    Markup.button.callback('💑 Married', 'setup:status:Married'),
  ],
  [Markup.button.callback('🎭 Complicated', 'setup:status:Complicated')],
]);

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━
// MOOD KEYBOARD
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━
const moodKeyboard = () => Markup.inlineKeyboard([
  [
    Markup.button.callback('😊 Happy', 'setup:mood:Happy'),
    Markup.button.callback('😢 Sad', 'setup:mood:Sad'),
  ],
  [
    Markup.button.callback('🎉 Excited', 'setup:mood:Excited'),
    Markup.button.callback('😴 Lazy', 'setup:mood:Lazy'),
  ],
  [
    Markup.button.callback('😍 Romantic', 'setup:mood:Romantic'),
    Markup.button.callback('🤔 Thoughtful', 'setup:mood:Thoughtful'),
  ],
  [
    Markup.button.callback('😤 Frustrated', 'setup:mood:Frustrated'),
    Markup.button.callback('😎 Chill', 'setup:mood:Chill'),
  ],
]);

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━
// THEME KEYBOARD
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━
const themeKeyboard = () => Markup.inlineKeyboard([
  [
    Markup.button.callback('⚫ Neon Black', 'theme:Neon Black'),
    Markup.button.callback('👑 Royal Gold', 'theme:Royal Gold'),
  ],
  [
    Markup.button.callback('🌌 Galaxy Purple', 'theme:Galaxy Purple'),
    Markup.button.callback('🌸 Sakura Pink', 'theme:Sakura Pink'),
  ],
  [
    Markup.button.callback('💚 Hacker Green', 'theme:Hacker Green'),
    Markup.button.callback('🌙 Midnight Blue', 'theme:Midnight Blue'),
  ],
]);

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━
// INTERESTS KEYBOARD
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━
const interestsKeyboard = () => Markup.inlineKeyboard([
  [
    Markup.button.callback('🎵 Music', 'interest:Music'),
    Markup.button.callback('🎮 Gaming', 'interest:Gaming'),
    Markup.button.callback('📚 Books', 'interest:Books'),
  ],
  [
    Markup.button.callback('🎬 Movies', 'interest:Movies'),
    Markup.button.callback('🍕 Food', 'interest:Food'),
    Markup.button.callback('✈️ Travel', 'interest:Travel'),
  ],
  [
    Markup.button.callback('💪 Fitness', 'interest:Fitness'),
    Markup.button.callback('🎨 Art', 'interest:Art'),
    Markup.button.callback('💻 Tech', 'interest:Tech'),
  ],
  [
    Markup.button.callback('🌿 Nature', 'interest:Nature'),
    Markup.button.callback('🐾 Animals', 'interest:Animals'),
    Markup.button.callback('🎭 Drama', 'interest:Drama'),
  ],
  [
    Markup.button.callback('📸 Photography', 'interest:Photography'),
    Markup.button.callback('🎤 Singing', 'interest:Singing'),
    Markup.button.callback('🏃 Sports', 'interest:Sports'),
  ],
  [Markup.button.callback('✅ Done', 'interest:done')],
]);

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━
// BACK BUTTON
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━
const backToMainKeyboard = () => Markup.inlineKeyboard([
  [Markup.button.callback('🔙 Main Menu', 'menu:main')],
]);

const confirmKeyboard = (action, label = 'Confirm') => Markup.inlineKeyboard([
  [
    Markup.button.callback(`✅ ${label}`, `confirm:${action}`),
    Markup.button.callback('❌ Cancel', 'cancel'),
  ],
]);

module.exports = {
  mainMenuKeyboard,
  matchingKeyboard,
  matchFiltersKeyboard,
  activeChatKeyboard,
  chatSearchKeyboard,
  profileKeyboard,
  profileEditKeyboard,
  datingCardKeyboard,
  datingMenuKeyboard,
  exploreKeyboard,
  roomsMenuKeyboard,
  inRoomKeyboard,
  vipMenuKeyboard,
  shopKeyboard,
  giftKeyboard,
  rewardsKeyboard,
  leaderboardKeyboard,
  settingsKeyboard,
  storiesKeyboard,
  aiAssistantKeyboard,
  funZoneKeyboard,
  voiceRoomsKeyboard,
  supportKeyboard,
  eventsKeyboard,
  safetyKeyboard,
  socialHubKeyboard,
  adminPanelKeyboard,
  genderKeyboard,
  relationshipKeyboard,
  moodKeyboard,
  themeKeyboard,
  interestsKeyboard,
  backToMainKeyboard,
  confirmKeyboard,
};
