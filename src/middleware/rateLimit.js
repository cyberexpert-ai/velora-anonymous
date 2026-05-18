'use strict';
const NodeCache = require('node-cache');

const rateLimitCache = new NodeCache({ stdTTL: 60, checkperiod: 30 });

const LIMITS = {
  default: { max: 30, window: 60 },
  message: { max: 20, window: 60 },
  match: { max: 10, window: 60 },
  gift: { max: 20, window: 60 },
  room: { max: 30, window: 60 },
};

function createRateLimiter(type = 'default') {
  const limit = LIMITS[type] || LIMITS.default;
  
  return async (ctx, next) => {
    if (!ctx.from) return next();
    
    const key = `rl:${type}:${ctx.from.id}`;
    const current = rateLimitCache.get(key) || 0;
    
    if (current >= limit.max) {
      try {
        await ctx.answerCbQuery('⚡ Too fast! Please slow down.', { show_alert: false });
      } catch {}
      return;
    }
    
    rateLimitCache.set(key, current + 1, limit.window);
    return next();
  };
}

module.exports = { createRateLimiter };
