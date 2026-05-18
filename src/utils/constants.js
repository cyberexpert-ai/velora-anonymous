'use strict';

const GIFTS = {
  rose:      { emoji: '🌹', name: 'Rose',        cost: 10,   gems: 0 },
  teddy:     { emoji: '🧸', name: 'Teddy Bear',   cost: 20,   gems: 0 },
  chocolate: { emoji: '🍫', name: 'Chocolate',    cost: 15,   gems: 0 },
  diamond:   { emoji: '💎', name: 'Diamond',      cost: 50,   gems: 1 },
  crown:     { emoji: '👑', name: 'Crown',        cost: 100,  gems: 2 },
  car:       { emoji: '🚗', name: 'Luxury Car',   cost: 200,  gems: 5 },
  jet:       { emoji: '✈️', name: 'Private Jet',  cost: 500,  gems: 15 },
  galaxy:    { emoji: '🌌', name: 'Galaxy Gift',  cost: 1000, gems: 30 },
};

const VIP_LEVELS = {
  silver:  { label: '💠 Silver VIP',  price: 199,  days: 30, priority: 1 },
  gold:    { label: '🔥 Gold VIP',    price: 499,  days: 30, priority: 2 },
  royal:   { label: '👑 Royal VIP',   price: 999,  days: 30, priority: 3 },
  supreme: { label: '🌌 Supreme VIP', price: 1999, days: 30, priority: 4 },
};

const VIP_BENEFITS = {
  silver:  ['Instant matching', '50 skips/day', 'Profile boost x2', 'Verified badge', 'Silver frame'],
  gold:    ['Priority matchmaking', 'Unlimited skips', 'HD media', 'Exclusive rooms', 'Incognito mode', 'Gold frame'],
  royal:   ['Supreme priority', 'Profile boost x5', 'AI dating assistant', 'Custom themes', 'No ads', 'Royal frame'],
  supreme: ['God-tier matching', 'Direct message anyone', 'Revenue sharing', 'Custom AI persona', 'Supreme badge', 'Supreme frame'],
};

const THEMES = {
  'Neon Black':    { bg: '#0a0a0a', accent: '#00f5ff', emoji: '⚫' },
  'Royal Gold':    { bg: '#1a1000', accent: '#ffd700', emoji: '👑' },
  'Galaxy Purple': { bg: '#0d0016', accent: '#bf5cff', emoji: '🌌' },
  'Sakura Pink':   { bg: '#1a0010', accent: '#ff69b4', emoji: '🌸' },
  'Hacker Green':  { bg: '#001a00', accent: '#00ff41', emoji: '💚' },
  'Midnight Blue': { bg: '#000d1a', accent: '#4169e1', emoji: '🌙' },
};

const INTERESTS = [
  'Music', 'Gaming', 'Books', 'Movies', 'Food', 'Travel',
  'Fitness', 'Art', 'Tech', 'Nature', 'Animals', 'Drama',
  'Photography', 'Singing', 'Sports', 'Fashion', 'Cooking',
  'Dancing', 'Writing', 'Anime', 'K-pop', 'Cricket', 'Yoga',
];

const MOODS = [
  'Happy', 'Sad', 'Excited', 'Lazy', 'Romantic',
  'Thoughtful', 'Frustrated', 'Chill', 'Bored', 'Motivated',
  'Anxious', 'Grateful', 'Playful', 'Dreamy', 'Confident',
];

const RELATIONSHIP_STATUSES = [
  'Single', 'In Relationship', 'Looking for Friends',
  'Married', 'Complicated', 'Open Relationship',
];

const PERSONALITY_TYPES = [
  'INTJ', 'INFP', 'ENFP', 'ENTP', 'ISFJ', 'ESFP',
  'Introvert', 'Extrovert', 'Ambivert', 'Thinker', 'Dreamer',
];

const ROOMS = {
  dating: { name: 'Dating Room', emoji: '❤️', desc: 'Find your match' },
  gaming: { name: 'Gaming Room', emoji: '🎮', desc: 'Talk games & play' },
  music:  { name: 'Music Room',  emoji: '🎵', desc: 'Share tracks & vibes' },
  fun:    { name: 'Fun Room',    emoji: '😂', desc: 'Jokes & good times' },
  night:  { name: 'Late Night Chat', emoji: '🌙', desc: 'Night owls only' },
};

const VOICE_ROOMS = {
  music:  { name: 'Music Room',  emoji: '🎵', desc: 'Live music sessions', participants: 0 },
  dating: { name: 'Dating Room', emoji: '❤️', desc: 'Meet your match live', participants: 0 },
  fun:    { name: 'Fun Room',    emoji: '😂', desc: 'Comedy & fun', participants: 0 },
  night:  { name: 'Night Room',  emoji: '🌙', desc: 'Late night chats', participants: 0 },
  gaming: { name: 'Gamer Room',  emoji: '🎮', desc: 'Gamers unite', participants: 0 },
  news:   { name: 'News Talk',   emoji: '📰', desc: 'Discuss current events', participants: 0 },
};

const TRUTH_QUESTIONS = [
  "What's your biggest secret you've never told anyone?",
  "Who was your first crush?",
  "What's the most embarrassing thing that ever happened to you?",
  "Have you ever lied to someone you love?",
  "What's your biggest fear?",
  "What's the worst date you've ever been on?",
  "Have you ever ghosted someone? Why?",
  "What's your most embarrassing guilty pleasure?",
  "What's something you regret?",
  "Who is your celebrity crush?",
  "What's the most childish thing you still do?",
  "Have you ever cheated on a test or exam?",
  "What's your most unpopular opinion?",
  "What's the weirdest dream you've had?",
  "What's one thing you wish you could change about yourself?",
];

const DARE_CHALLENGES = [
  "Send a voice message singing your favorite song",
  "Share your most embarrassing selfie",
  "Write a short poem about the person you last chatted with",
  "Tell a joke right now",
  "Share 3 random facts about yourself",
  "Do your best impression of an animal and voice it",
  "Describe your perfect date in 30 seconds",
  "Send a message to someone you haven't talked to in months",
  "Share your screen time for this week",
  "Tell your most cringeworthy pickup line",
];

const NHIE_STATEMENTS = [
  "Never have I ever lied about my age",
  "Never have I ever fallen asleep during a movie",
  "Never have I ever texted the wrong person",
  "Never have I ever stood someone up on a date",
  "Never have I ever eaten food off the floor",
  "Never have I ever pretended to be sick to avoid something",
  "Never have I ever cried during an animated movie",
  "Never have I ever stalked someone's social media for hours",
  "Never have I ever sent a risky text to the wrong person",
  "Never have I ever forgotten someone's name mid-conversation",
];

const QUIZ_QUESTIONS = [
  { q: "What is the capital of Japan?", a: "Tokyo", options: ["Osaka", "Tokyo", "Kyoto", "Hiroshima"] },
  { q: "Who painted the Mona Lisa?", a: "Da Vinci", options: ["Picasso", "Da Vinci", "Michelangelo", "Rembrandt"] },
  { q: "What year did World War II end?", a: "1945", options: ["1944", "1945", "1946", "1943"] },
  { q: "What is the largest planet in our solar system?", a: "Jupiter", options: ["Saturn", "Jupiter", "Neptune", "Uranus"] },
  { q: "Who wrote Romeo and Juliet?", a: "Shakespeare", options: ["Dickens", "Shakespeare", "Austen", "Twain"] },
  { q: "What is the chemical symbol for gold?", a: "Au", options: ["Go", "Gd", "Au", "Ag"] },
  { q: "Which country has the most natural lakes?", a: "Canada", options: ["Russia", "Canada", "USA", "Finland"] },
  { q: "How many sides does a hexagon have?", a: "6", options: ["5", "6", "7", "8"] },
  { q: "What is the fastest land animal?", a: "Cheetah", options: ["Lion", "Cheetah", "Horse", "Greyhound"] },
  { q: "Which ocean is the largest?", a: "Pacific", options: ["Atlantic", "Pacific", "Indian", "Arctic"] },
];

const AI_PICKUP_LINES = [
  "Are you a magician? Because whenever I look at your profile, everyone else disappears. ✨",
  "Do you believe in love at first message, or should I type again? 💌",
  "If you were a song, you'd be a chart-topper in every country. 🎵",
  "Are you an alarm clock? Because you've woken up feelings I thought were asleep. ⏰",
  "If beauty were WiFi, you'd be the strongest signal in the room. 📶",
  "Are you from outer space? Because your vibe is out of this world. 🚀",
  "If I were a camera, I'd focus on you and never stop clicking. 📸",
  "You must be a library book, because I can't stop checking you out. 📚",
  "Are you a sunrise? Because you brighten up my entire feed. 🌅",
  "If you were a star, the universe would revolve around you. ⭐",
  "Do you have a map? I keep getting lost in your vibes. 🗺️",
  "Are you a movie? Because I'd rewatch you every single day. 🎬",
  "If looks could talk, yours would write a bestseller. 📖",
  "You must be made of copper and tellurium because you're CuTe. 🔬",
  "Is your name Google? Because you have everything I've been searching for. 🔍",
];

const AI_ICEBREAKERS = [
  "If you could travel anywhere in the world tomorrow, where would you go? 🌍",
  "What's the last song that got stuck in your head? 🎵",
  "What would your perfect Sunday look like? ☀️",
  "If you could have dinner with any fictional character, who would it be? 🍽️",
  "What's your most controversial food opinion? 🍕",
  "What's a movie that changed your perspective on life? 🎬",
  "If you could learn any skill instantly, what would it be? 💡",
  "What's the best piece of advice you've ever received? 💬",
  "What does your perfect morning routine look like? ☕",
  "If you had to describe yourself in 3 emojis, what would they be? 😊",
  "What's your hidden talent? 🎭",
  "Dogs or cats? This is very important. 🐶🐱",
  "What's your go-to comfort food? 🍜",
  "What would the title of your autobiography be? 📚",
  "What's something on your bucket list? 🪣",
];

const COIN_PACKAGES = [
  { id: 'coins_100',  coins: 100,  price: 29,   bonus: 0   },
  { id: 'coins_500',  coins: 500,  price: 99,   bonus: 50  },
  { id: 'coins_1000', coins: 1000, price: 179,  bonus: 200 },
  { id: 'coins_5000', coins: 5000, price: 699,  bonus: 1500 },
];

const GEM_PACKAGES = [
  { id: 'gems_10',  gems: 10,  price: 49,   bonus: 0  },
  { id: 'gems_50',  gems: 50,  price: 199,  bonus: 10 },
  { id: 'gems_100', gems: 100, price: 349,  bonus: 25 },
  { id: 'gems_500', gems: 500, price: 1499, bonus: 150 },
];

const EFFECT_PACKAGES = [
  { id: 'effect_sparkle', name: '✨ Sparkle Effect', description: 'Messages sparkle with animations', cost_gems: 5 },
  { id: 'effect_neon',    name: '🌈 Neon Glow',     description: 'Neon outline on messages',         cost_gems: 8 },
  { id: 'effect_fire',    name: '🔥 Fire Trail',     description: 'Fiery message effects',           cost_gems: 10 },
  { id: 'effect_galaxy',  name: '🌌 Galaxy Storm',   description: 'Galaxy particles effect',         cost_gems: 15 },
];

const BOOST_PACKAGES = [
  { id: 'boost_2x',  name: '⚡ 2x Boost',    desc: 'Double visibility for 1 hour',  cost_coins: 100 },
  { id: 'boost_5x',  name: '🚀 5x Boost',    desc: 'Top of the queue for 3 hours',  cost_coins: 250 },
  { id: 'boost_top', name: '👑 Elite Boost',  desc: 'Pin profile to top for 24h',    cost_gems: 20   },
];

const FAQ_ITEMS = [
  { q: "How does anonymous matching work?", a: "When you hit 'Start Matching', our AI finds a compatible user based on your preferences. Both identities remain hidden unless you choose to reveal yourself." },
  { q: "How do I get VIP?", a: "Go to 💎 VIP Membership from the main menu. Choose your plan and complete payment via UPI or Razorpay." },
  { q: "What are coins and gems?", a: "Coins are the primary currency for gifts and boosts. Gems are premium currency for exclusive items. Earn both through daily bonuses, referrals, and events." },
  { q: "How do I report someone?", a: "During a chat, press ⚠ Report. You can also go to 📞 Support → ⚠ Report User." },
  { q: "Can I recover a disconnected chat?", a: "You can save chats using 📌 Save Chat during a session. Saved chats appear in 📜 Chat History." },
  { q: "How do I earn daily bonuses?", a: "Open the bot daily and claim your bonus from 🪙 Rewards Center → 🎁 Daily Bonus. Streaks multiply your rewards!" },
];

module.exports = {
  GIFTS,
  VIP_LEVELS,
  VIP_BENEFITS,
  THEMES,
  INTERESTS,
  MOODS,
  RELATIONSHIP_STATUSES,
  PERSONALITY_TYPES,
  ROOMS,
  VOICE_ROOMS,
  TRUTH_QUESTIONS,
  DARE_CHALLENGES,
  NHIE_STATEMENTS,
  QUIZ_QUESTIONS,
  AI_PICKUP_LINES,
  AI_ICEBREAKERS,
  COIN_PACKAGES,
  GEM_PACKAGES,
  EFFECT_PACKAGES,
  BOOST_PACKAGES,
  FAQ_ITEMS,
};
