'use strict';
const { query } = require('../database/db');
const { mainMenuKeyboard, genderKeyboard, relationshipKeyboard, moodKeyboard, interestsKeyboard } = require('../utils/keyboards');
const { messages } = require('../utils/messages');
const { getProfile, getWallet, getActiveVip, safeReply, setSession, getSession } = require('../utils/helpers');
const { processReferral } = require('../services/economy');

async function handleStart(ctx) {
  const userId = ctx.from.id;
  const args = ctx.message?.text?.split(' ')[1]; // referral code
  
  // Process referral if present
  if (args && args.startsWith('ref_')) {
    const referrerId = parseInt(args.replace('ref_', ''));
    if (referrerId && referrerId !== userId) {
      const rewarded = await processReferral(referrerId, userId);
      if (rewarded) {
        try {
          await ctx.telegram.sendMessage(referrerId,
            `🎉 *Referral Bonus!*\n\nSomeone joined using your link!\n🪙 +100 Coins added to your wallet!`,
            { parse_mode: 'Markdown' }
          );
        } catch {}
      }
    }
  }
  
  const profile = await getProfile(userId);
  
  if (!profile || !profile.is_profile_complete) {
    // Start profile setup
    await setSession(userId, { state: 'setup', state_data: JSON.stringify({ step: 'name' }) });
    
    await ctx.reply(
      `🌌 *Welcome to Velora Anonymous!*\n\n` +
      `_Anonymous Chat • Dating • AI Matchmaking_\n\n` +
      `Let's set up your profile in *30 seconds*.\n` +
      `This helps us find your perfect matches! ✨\n\n` +
      `━━━━━━━━━━━━━━\n` +
      `👤 *Step 1 of 7*\n\n` +
      `What should we call you?\n` +
      `_(Enter your display name — can be a nickname)_`,
      { parse_mode: 'Markdown' }
    );
    return;
  }
  
  await showMainMenu(ctx);
}

async function showMainMenu(ctx, editMsg = false) {
  const userId = ctx.from?.id || ctx.callbackQuery?.from?.id;
  const name = ctx.from?.first_name || 'Friend';
  
  const msgText = messages.welcome(name);
  const keyboard = mainMenuKeyboard();
  
  try {
    if (editMsg && ctx.callbackQuery) {
      await ctx.editMessageText(msgText, { parse_mode: 'Markdown', ...keyboard });
    } else {
      await ctx.reply(msgText, { parse_mode: 'Markdown', ...keyboard });
    }
  } catch {
    await ctx.reply(msgText, { parse_mode: 'Markdown', ...keyboard });
  }
}

async function handleProfileSetup(ctx) {
  const userId = ctx.from.id;
  const text = ctx.message?.text?.trim();
  
  if (!text) return;
  
  const session = await getSession(userId);
  if (session.state !== 'setup') return false;
  
  let stateData = {};
  try { stateData = JSON.parse(session.state_data || '{}'); } catch {}
  
  const step = stateData.step || 'name';
  
  switch (step) {
    case 'name': {
      if (text.length < 2 || text.length > 30) {
        await ctx.reply('⚠️ Name must be 2–30 characters. Try again:');
        return true;
      }
      stateData.name = text;
      stateData.step = 'age';
      await setSession(userId, { state_data: JSON.stringify(stateData) });
      await ctx.reply(
        `✅ Nice to meet you, *${text}*!\n\n` +
        `━━━━━━━━━━━━━━\n👤 *Step 2 of 7*\n\n` +
        `🎂 How old are you?\n_(Enter your age, e.g. 21)_`,
        { parse_mode: 'Markdown' }
      );
      break;
    }
    
    case 'age': {
      const age = parseInt(text);
      if (isNaN(age) || age < 13 || age > 99) {
        await ctx.reply('⚠️ Please enter a valid age (13–99):');
        return true;
      }
      stateData.age = age;
      stateData.step = 'gender';
      await setSession(userId, { state_data: JSON.stringify(stateData) });
      await ctx.reply(
        `━━━━━━━━━━━━━━\n👤 *Step 3 of 7*\n\n⚧ What's your gender?`,
        { parse_mode: 'Markdown', ...genderKeyboard() }
      );
      break;
    }
    
    case 'country': {
      if (text.length < 2 || text.length > 50) {
        await ctx.reply('⚠️ Enter a valid country name:');
        return true;
      }
      stateData.country = text;
      stateData.step = 'bio';
      await setSession(userId, { state_data: JSON.stringify(stateData) });
      await ctx.reply(
        `━━━━━━━━━━━━━━\n👤 *Step 5 of 7*\n\n` +
        `📝 Write a short bio about yourself\n_(Max 150 characters — or type "skip")_`,
        { parse_mode: 'Markdown' }
      );
      break;
    }
    
    case 'bio': {
      if (text.toLowerCase() !== 'skip' && text.length > 150) {
        await ctx.reply('⚠️ Bio must be under 150 characters. Try again or type "skip":');
        return true;
      }
      stateData.bio = text.toLowerCase() === 'skip' ? '' : text;
      stateData.step = 'interests';
      await setSession(userId, { state_data: JSON.stringify(stateData), state: 'setup_interests' });
      stateData.selectedInterests = [];
      await setSession(userId, { state_data: JSON.stringify(stateData) });
      await ctx.reply(
        `━━━━━━━━━━━━━━\n👤 *Step 6 of 7*\n\n` +
        `🎯 Select your interests\n_(Choose up to 5 — tap each one)_`,
        { parse_mode: 'Markdown', ...interestsKeyboard() }
      );
      break;
    }
    
    default:
      return false;
  }
  
  return true;
}

async function handleSetupCallback(ctx) {
  const userId = ctx.from.id;
  const data = ctx.callbackQuery.data;
  
  const session = await getSession(userId);
  let stateData = {};
  try { stateData = JSON.parse(session.state_data || '{}'); } catch {}
  
  if (data.startsWith('setup:gender:')) {
    const gender = data.split(':')[2];
    stateData.gender = gender;
    stateData.step = 'relationship_status';
    await setSession(userId, { state_data: JSON.stringify(stateData) });
    await ctx.answerCbQuery(`✅ Gender set!`);
    await ctx.reply(
      `━━━━━━━━━━━━━━\n👤 *Step 4 of 7*\n\n` +
      `💑 What's your relationship status?`,
      { parse_mode: 'Markdown', ...relationshipKeyboard() }
    );
    return;
  }
  
  if (data.startsWith('setup:status:')) {
    const status = data.split(':').slice(2).join(':');
    stateData.relationship_status = status;
    stateData.step = 'country';
    await setSession(userId, { state_data: JSON.stringify(stateData) });
    await ctx.answerCbQuery(`✅ Status set!`);
    await ctx.reply(
      `━━━━━━━━━━━━━━\n👤 *Step 4.5 of 7*\n\n` +
      `📍 Which country are you from?\n_(Type your country name)_`,
      { parse_mode: 'Markdown' }
    );
    return;
  }
  
  if (data.startsWith('setup:mood:')) {
    const mood = data.split(':')[2];
    stateData.mood = mood;
    await saveProfile(ctx, userId, stateData);
    return;
  }
  
  if (data.startsWith('interest:')) {
    const interest = data.split(':')[1];
    
    if (interest === 'done') {
      // Move to mood step
      stateData.step = 'mood';
      await setSession(userId, { state_data: JSON.stringify(stateData) });
      await ctx.answerCbQuery('✅ Interests saved!');
      await ctx.reply(
        `━━━━━━━━━━━━━━\n👤 *Step 7 of 7*\n\n` +
        `😊 What's your current mood?`,
        { parse_mode: 'Markdown', ...moodKeyboard() }
      );
      return;
    }
    
    stateData.selectedInterests = stateData.selectedInterests || [];
    
    if (stateData.selectedInterests.includes(interest)) {
      stateData.selectedInterests = stateData.selectedInterests.filter(i => i !== interest);
      await ctx.answerCbQuery(`❌ ${interest} removed`);
    } else if (stateData.selectedInterests.length >= 5) {
      await ctx.answerCbQuery('⚠️ Max 5 interests!', { show_alert: true });
      return;
    } else {
      stateData.selectedInterests.push(interest);
      await ctx.answerCbQuery(`✅ ${interest} added!`);
    }
    
    await setSession(userId, { state_data: JSON.stringify(stateData) });
    return;
  }
}

async function saveProfile(ctx, userId, stateData) {
  try {
    // Create profile in DB
    await query(`
      INSERT INTO profiles (
        user_id, display_name, gender, age, country, bio,
        interests, relationship_status, mood_status, is_profile_complete
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, TRUE)
      ON CONFLICT (user_id) DO UPDATE SET
        display_name = EXCLUDED.display_name,
        gender = EXCLUDED.gender,
        age = EXCLUDED.age,
        country = EXCLUDED.country,
        bio = EXCLUDED.bio,
        interests = EXCLUDED.interests,
        relationship_status = EXCLUDED.relationship_status,
        mood_status = EXCLUDED.mood_status,
        is_profile_complete = TRUE,
        updated_at = NOW()
    `, [
      userId,
      stateData.name,
      stateData.gender,
      stateData.age,
      stateData.country,
      stateData.bio || '',
      stateData.selectedInterests || [],
      stateData.relationship_status || 'Single',
      stateData.mood || 'Happy',
    ]);
    
    // Clear setup session
    await setSession(userId, { state: 'idle', state_data: JSON.stringify({}) });
    
    // Give welcome coins
    const { addCoins, addGems } = require('../utils/helpers');
    await addCoins(userId, 100, 'Welcome bonus — Profile created!', 'earn');
    await addGems(userId, 5, 'Welcome bonus');
    
    await ctx.reply(
      `🎉 *Profile Created Successfully!*\n\n` +
      `Welcome to Velora Anonymous, *${stateData.name}*! 🌌\n\n` +
      `🎁 *Welcome Gift:*\n` +
      `🪙 +100 Coins\n` +
      `💎 +5 Gems\n\n` +
      `You're all set to start matching and chatting! ✨`,
      { parse_mode: 'Markdown' }
    );
    
    await showMainMenu(ctx);
  } catch (err) {
    await ctx.reply('❌ Error saving profile. Please try /start again.');
  }
}

module.exports = { handleStart, showMainMenu, handleProfileSetup, handleSetupCallback, saveProfile };
