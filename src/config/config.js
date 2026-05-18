'use strict';
require('dotenv').config();

const config = {
  bot: {
    token: process.env.BOT_TOKEN,
    username: process.env.BOT_USERNAME || 'VeloraAnonymousBot',
    adminIds: (process.env.ADMIN_IDS || '').split(',').map(id => parseInt(id.trim())).filter(Boolean),
  },
  db: {
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
    max: 20,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000,
  },
  app: {
    port: parseInt(process.env.PORT) || 3000,
    nodeEnv: process.env.NODE_ENV || 'development',
  },
  economy: {
    dailyBonusCoins: parseInt(process.env.DAILY_BONUS_COINS) || 50,
    dailyBonusGems: parseInt(process.env.DAILY_BONUS_GEMS) || 5,
    referralCoins: 100,
    matchBonus: 10,
    messageBonus: 1,
    giftCostRose: 10,
    giftCostDiamond: 50,
    giftCostCrown: 100,
    giftCostTeddy: 20,
    giftCostChocolate: 15,
    giftCostCar: 200,
    giftCostJet: 500,
    giftCostGalaxy: 1000,
  },
  vip: {
    silverPrice: parseInt(process.env.VIP_SILVER_PRICE) || 199,
    goldPrice: parseInt(process.env.VIP_GOLD_PRICE) || 499,
    royalPrice: parseInt(process.env.VIP_ROYAL_PRICE) || 999,
    supremePrice: parseInt(process.env.VIP_SUPREME_PRICE) || 1999,
    silverDays: 30,
    goldDays: 30,
    royalDays: 30,
    supremeDays: 30,
  },
  matching: {
    maxQueueSize: parseInt(process.env.MAX_QUEUE_SIZE) || 10000,
    timeoutSeconds: parseInt(process.env.MATCH_TIMEOUT_SECONDS) || 120,
    maxActiveChats: 50000,
  },
  payment: {
    razorpayKeyId: process.env.RAZORPAY_KEY_ID,
    razorpayKeySecret: process.env.RAZORPAY_KEY_SECRET,
    upiId: process.env.UPI_ID || 'velora@upi',
  },
  ai: {
    openaiKey: process.env.OPENAI_API_KEY,
  },
};

module.exports = config;
