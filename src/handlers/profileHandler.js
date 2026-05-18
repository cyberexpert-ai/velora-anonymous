'use strict';
const { query } = require('../database/db');
const { profileKeyboard, profileEditKeyboard, genderKeyboard, relationshipKeyboard, moodKeyboard, themeKeyboard, backToMainKeyboard } = require('../utils/keyboards');
const { messages, getVipBadge } = require('../utils/messages');
const { getUserFull, safeEditOrReply, safeCbAnswer, setSession, getSession } = require('../utils/helpers');

async function showMyProfile(ctx) {
  const userId = ctx.from.id;
  const { profile, stats, vip } = await getUserFull(userId);
  
  if (!profile || !profile.is_profile_complete) {
    await safeEditOrReply(ctx,
      `⚠️ *Profile Incomplete*\n\nPlease complete your profile setup first.\nSend /start to begin!`,
      { parse_mode: 'Markdown', ...backToMainKeyboard() }
    );
    return;
  }
  
  const card = messages.profileCard(profile, stats, vip);
  
  if (profile.photo_file_id) {
    try {
      if (ctx.callbackQuery) {
        await ctx.deleteMessage().catch(() => {});
      }
      await ctx.replyWithPhoto(profile.photo_file_id, {
        caption: card,
        parse_mode: 'Markdown',
        ...profileKeyboard(true)
      });
      return;
    } catch {}
  }
  
  await safeEditOrReply(ctx, card, { parse_mode: 'Markdown', ...profileKeyboard(true) });
}

async function showEditProfile(ctx) {
  await safeEditOrReply(ctx,
    `✏️ *Edit Your Profile*\n\nSelect what you'd like to update:`,
    { parse_mode: 'Markdown', ...profileEditKeyboard() }
  );
}

async function handleEditCallback(ctx, field) {
  const userId = ctx.from.id;
  await safeCbAnswer(ctx);
  
  const prompts = {
    name:    { text: `📝 Enter your new display name:\n_(2–30 characters)_`,     step: 'edit_name' },
    age:     { text: `🎂 Enter your new age:\n_(13–99)_`,                         step: 'edit_age' },
    country: { text: `📍 Enter your country:`,                                     step: 'edit_country' },
    bio:     { text: `📝 Write a new bio:\n_(Max 150 characters, or "skip")_`,    step: 'edit_bio' },
    city:    { text: `🏙 Enter your city:`,                                        step: 'edit_city' },
  };
  
  if (prompts[field]) {
    await setSession(userId, { state: prompts[field].step });
    await ctx.reply(prompts[field].text, { parse_mode: 'Markdown' });
    return;
  }
  
  // Keyboard-based fields
  if (field === 'gender') {
    await setSession(userId, { state: 'edit_gender' });
    await ctx.reply(`⚧ Select your gender:`, genderKeyboard());
    return;
  }
  if (field === 'relationship_status') {
    await setSession(userId, { state: 'edit_relationship_status' });
    await ctx.reply(`💑 Select your relationship status:`, relationshipKeyboard());
    return;
  }
  if (field === 'mood') {
    await setSession(userId, { state: 'edit_mood' });
    await ctx.reply(`😊 What's your mood today?`, moodKeyboard());
    return;
  }
  if (field === 'theme') {
    await setSession(userId, { state: 'edit_theme' });
    await ctx.reply(`🎨 Select your theme:`, themeKeyboard());
    return;
  }
  if (field === 'photo') {
    await setSession(userId, { state: 'edit_photo' });
    await ctx.reply(`🖼 Send me your new profile photo:`);
    return;
  }
  if (field === 'voice_intro') {
    await setSession(userId, { state: 'edit_voice' });
    await ctx.reply(`🎙 Send me your voice introduction:`);
    return;
  }
  if (field === 'language') {
    await setSession(userId, { state: 'edit_language' });
    await ctx.reply(`🌎 Enter your preferred language:\n_(e.g. English, Hindi, Bengali)_`);
    return;
  }
  if (field === 'interests') {
    const { interestsKeyboard } = require('../utils/keyboards');
    await setSession(userId, { state: 'edit_interests', state_data: JSON.stringify({ selectedInterests: [] }) });
    await ctx.reply(`🎯 Select your new interests _(up to 5)_:`, interestsKeyboard());
    return;
  }
}

async function handleProfileTextInput(ctx) {
  const userId = ctx.from.id;
  const session = await getSession(userId);
  const text = ctx.message?.text?.trim();
  const state = session?.state;
  
  const textFields = {
    'edit_name':    { field: 'display_name',         validate: (t) => t.length >= 2 && t.length <= 30, err: '⚠️ Name must be 2–30 characters.' },
    'edit_country': { field: 'country',               validate: (t) => t.length >= 2,                  err: '⚠️ Enter a valid country.' },
    'edit_city':    { field: 'city',                  validate: (t) => t.length >= 2,                  err: '⚠️ Enter a valid city.' },
    'edit_bio':     { field: 'bio',                   validate: (t) => t.length <= 150,                err: '⚠️ Bio must be under 150 characters.' },
    'edit_language':{ field: 'languages',             validate: (t) => t.length >= 2,                  err: '⚠️ Enter a valid language.' },
  };
  
  if (textFields[state]) {
    const cfg = textFields[state];
    
    if (state === 'edit_bio' && text.toLowerCase() === 'skip') {
      await updateProfileField(ctx, userId, 'bio', '');
      return true;
    }
    
    if (!cfg.validate(text)) {
      await ctx.reply(cfg.err);
      return true;
    }
    
    const value = state === 'edit_language' ? [text] : text;
    await updateProfileField(ctx, userId, cfg.field, value);
    return true;
  }
  
  if (state === 'edit_age') {
    const age = parseInt(text);
    if (isNaN(age) || age < 13 || age > 99) {
      await ctx.reply('⚠️ Enter a valid age (13–99):');
      return true;
    }
    await updateProfileField(ctx, userId, 'age', age);
    return true;
  }
  
  return false;
}

async function handleProfilePhotoInput(ctx) {
  const userId = ctx.from.id;
  const session = await getSession(userId);
  
  if (session?.state !== 'edit_photo') return false;
  
  const photo = ctx.message?.photo;
  if (!photo?.length) {
    await ctx.reply('⚠️ Please send a photo image.');
    return true;
  }
  
  const fileId = photo[photo.length - 1].file_id;
  await updateProfileField(ctx, userId, 'photo_file_id', fileId);
  return true;
}

async function handleProfileVoiceInput(ctx) {
  const userId = ctx.from.id;
  const session = await getSession(userId);
  
  if (session?.state !== 'edit_voice') return false;
  
  const voice = ctx.message?.voice;
  if (!voice) {
    await ctx.reply('⚠️ Please send a voice message.');
    return true;
  }
  
  await updateProfileField(ctx, userId, 'voice_intro_file_id', voice.file_id);
  return true;
}

async function handleProfileCallbacks(ctx, data) {
  const userId = ctx.from.id;
  
  // Gender edit callback
  if (data.startsWith('setup:gender:') || ctx.session?.state === 'edit_gender') {
    const gender = data.split(':')[2];
    if (gender) {
      await safeCbAnswer(ctx, '✅ Updated!');
      await updateProfileField(ctx, userId, 'gender', gender, true);
      return true;
    }
  }
  
  // Mood & status edit via callback
  if (data.startsWith('setup:mood:')) {
    const mood = data.split(':')[2];
    await safeCbAnswer(ctx, '✅ Mood updated!');
    await updateProfileField(ctx, userId, 'mood_status', mood, true);
    return true;
  }
  
  if (data.startsWith('setup:status:')) {
    const status = data.split(':').slice(2).join(':');
    await safeCbAnswer(ctx, '✅ Status updated!');
    await updateProfileField(ctx, userId, 'relationship_status', status, true);
    return true;
  }
  
  if (data.startsWith('theme:')) {
    const theme = data.split(':').slice(1).join(':');
    await safeCbAnswer(ctx, `🎨 Theme: ${theme}!`);
    await updateProfileField(ctx, userId, 'theme', theme, true);
    return true;
  }
  
  return false;
}

async function updateProfileField(ctx, userId, field, value, silent = false) {
  await query(
    `UPDATE profiles SET ${field} = $2, updated_at = NOW() WHERE user_id = $1`,
    [userId, value]
  );
  await setSession(userId, { state: 'idle' });
  
  if (!silent) {
    await ctx.reply(
      `✅ *Profile updated!*\n\nYour changes have been saved. 🌟`,
      { parse_mode: 'Markdown', ...profileEditKeyboard() }
    );
  }
}

module.exports = {
  showMyProfile,
  showEditProfile,
  handleEditCallback,
  handleProfileTextInput,
  handleProfilePhotoInput,
  handleProfileVoiceInput,
  handleProfileCallbacks,
};
