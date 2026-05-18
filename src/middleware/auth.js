'use strict';
const { query } = require('../database/db');
const { logger } = require('./logger');

async function authMiddleware(ctx, next) {
  if (!ctx.from) return next();
  
  const { id, username, first_name, last_name, language_code } = ctx.from;
  
  try {
    // Upsert user
    await query(`
      INSERT INTO users (id, telegram_username, first_name, last_name, language_code, last_active)
      VALUES ($1, $2, $3, $4, $5, NOW())
      ON CONFLICT (id) DO UPDATE SET
        telegram_username = EXCLUDED.telegram_username,
        first_name = EXCLUDED.first_name,
        last_name = EXCLUDED.last_name,
        last_active = NOW()
    `, [id, username, first_name, last_name || '', language_code || 'en']);
    
    // Ensure wallet exists
    await query(`
      INSERT INTO wallets (user_id) VALUES ($1)
      ON CONFLICT (user_id) DO NOTHING
    `, [id]);
    
    // Ensure stats exist
    await query(`
      INSERT INTO user_stats (user_id) VALUES ($1)
      ON CONFLICT (user_id) DO NOTHING
    `, [id]);
    
    // Ensure session exists
    await query(`
      INSERT INTO user_sessions (user_id) VALUES ($1)
      ON CONFLICT (user_id) DO NOTHING
    `, [id]);
    
    // Check ban
    const banRes = await query(
      `SELECT is_banned, ban_reason, ban_until FROM users WHERE id = $1`,
      [id]
    );
    
    const user = banRes.rows[0];
    if (user?.is_banned) {
      const until = user.ban_until
        ? `\n⏰ Until: ${new Date(user.ban_until).toLocaleDateString()}`
        : '\n🔒 Permanent ban';
      
      await ctx.reply(
        `🚫 *Account Suspended*\n\n` +
        `Your account has been suspended.\n` +
        `📋 Reason: ${user.ban_reason || 'Violation of Terms'}` +
        until +
        `\n\n📩 Contact @VeloraSupport to appeal.`,
        { parse_mode: 'Markdown' }
      );
      return;
    }
    
    ctx.dbUser = user;
    return next();
    
  } catch (err) {
    logger.error('Auth middleware error:', err);
    return next();
  }
}

module.exports = { authMiddleware };
