-- ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
-- 🌌 VELORA ANONYMOUS — Complete Database Schema
-- ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

-- Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- ━━━━━━━━━━━━━━━━━━━━━━━━
-- USERS TABLE
-- ━━━━━━━━━━━━━━━━━━━━━━━━
CREATE TABLE IF NOT EXISTS users (
  id BIGINT PRIMARY KEY,
  telegram_username VARCHAR(100),
  first_name VARCHAR(100),
  last_name VARCHAR(100),
  language_code VARCHAR(10) DEFAULT 'en',
  is_banned BOOLEAN DEFAULT FALSE,
  is_muted BOOLEAN DEFAULT FALSE,
  ban_reason TEXT,
  ban_until TIMESTAMP,
  mute_until TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW(),
  last_active TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- ━━━━━━━━━━━━━━━━━━━━━━━━
-- PROFILES TABLE
-- ━━━━━━━━━━━━━━━━━━━━━━━━
CREATE TABLE IF NOT EXISTS profiles (
  user_id BIGINT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  display_name VARCHAR(50),
  gender VARCHAR(20),
  age INTEGER CHECK (age >= 13 AND age <= 99),
  country VARCHAR(50),
  city VARCHAR(50),
  languages TEXT[] DEFAULT '{}',
  interests TEXT[] DEFAULT '{}',
  relationship_status VARCHAR(30) DEFAULT 'Single',
  personality_type VARCHAR(30),
  mood_status VARCHAR(50) DEFAULT 'Happy',
  bio TEXT,
  photo_file_id TEXT,
  voice_intro_file_id TEXT,
  is_verified BOOLEAN DEFAULT FALSE,
  is_profile_complete BOOLEAN DEFAULT FALSE,
  profile_views INTEGER DEFAULT 0,
  setup_step VARCHAR(30) DEFAULT 'name',
  theme VARCHAR(30) DEFAULT 'Neon Black',
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- ━━━━━━━━━━━━━━━━━━━━━━━━
-- VIP SUBSCRIPTIONS
-- ━━━━━━━━━━━━━━━━━━━━━━━━
CREATE TABLE IF NOT EXISTS vip_subscriptions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id BIGINT REFERENCES users(id) ON DELETE CASCADE,
  vip_level VARCHAR(20) NOT NULL,
  started_at TIMESTAMP DEFAULT NOW(),
  expires_at TIMESTAMP NOT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  payment_method VARCHAR(30),
  amount_paid NUMERIC(10,2),
  created_at TIMESTAMP DEFAULT NOW()
);

-- ━━━━━━━━━━━━━━━━━━━━━━━━
-- ECONOMY / WALLET
-- ━━━━━━━━━━━━━━━━━━━━━━━━
CREATE TABLE IF NOT EXISTS wallets (
  user_id BIGINT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  coins BIGINT DEFAULT 0,
  gems INTEGER DEFAULT 0,
  vip_tokens INTEGER DEFAULT 0,
  total_earned_coins BIGINT DEFAULT 0,
  total_spent_coins BIGINT DEFAULT 0,
  last_daily_bonus DATE,
  daily_streak INTEGER DEFAULT 0,
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS transactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id BIGINT REFERENCES users(id) ON DELETE CASCADE,
  type VARCHAR(30) NOT NULL,
  currency VARCHAR(10) NOT NULL,
  amount INTEGER NOT NULL,
  balance_after INTEGER,
  description TEXT,
  reference_id TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

-- ━━━━━━━━━━━━━━━━━━━━━━━━
-- MATCHES & CHATS
-- ━━━━━━━━━━━━━━━━━━━━━━━━
CREATE TABLE IF NOT EXISTS active_matches (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user1_id BIGINT REFERENCES users(id) ON DELETE CASCADE,
  user2_id BIGINT REFERENCES users(id) ON DELETE CASCADE,
  match_type VARCHAR(30) DEFAULT 'random',
  compatibility_score INTEGER DEFAULT 0,
  started_at TIMESTAMP DEFAULT NOW(),
  is_active BOOLEAN DEFAULT TRUE,
  UNIQUE(user1_id, user2_id)
);

CREATE TABLE IF NOT EXISTS match_queue (
  user_id BIGINT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  gender_pref VARCHAR(20) DEFAULT 'both',
  age_min INTEGER DEFAULT 13,
  age_max INTEGER DEFAULT 99,
  country_pref VARCHAR(50),
  language_pref VARCHAR(20),
  match_type VARCHAR(30) DEFAULT 'random',
  vip_only BOOLEAN DEFAULT FALSE,
  verified_only BOOLEAN DEFAULT FALSE,
  queued_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS chat_history (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  match_id UUID REFERENCES active_matches(id) ON DELETE CASCADE,
  sender_id BIGINT REFERENCES users(id) ON DELETE CASCADE,
  message_type VARCHAR(20) DEFAULT 'text',
  content TEXT,
  file_id TEXT,
  is_deleted BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS saved_chats (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id BIGINT REFERENCES users(id) ON DELETE CASCADE,
  match_id UUID,
  partner_nickname VARCHAR(50),
  message_count INTEGER DEFAULT 0,
  saved_at TIMESTAMP DEFAULT NOW()
);

-- ━━━━━━━━━━━━━━━━━━━━━━━━
-- DATING HUB
-- ━━━━━━━━━━━━━━━━━━━━━━━━
CREATE TABLE IF NOT EXISTS likes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  from_user_id BIGINT REFERENCES users(id) ON DELETE CASCADE,
  to_user_id BIGINT REFERENCES users(id) ON DELETE CASCADE,
  like_type VARCHAR(20) DEFAULT 'like',
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(from_user_id, to_user_id)
);

CREATE TABLE IF NOT EXISTS dating_matches (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user1_id BIGINT REFERENCES users(id) ON DELETE CASCADE,
  user2_id BIGINT REFERENCES users(id) ON DELETE CASCADE,
  compatibility INTEGER DEFAULT 0,
  matched_at TIMESTAMP DEFAULT NOW(),
  is_active BOOLEAN DEFAULT TRUE
);

-- ━━━━━━━━━━━━━━━━━━━━━━━━
-- ANONYMOUS ROOMS
-- ━━━━━━━━━━━━━━━━━━━━━━━━
CREATE TABLE IF NOT EXISTS rooms (
  id VARCHAR(50) PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  description TEXT,
  emoji VARCHAR(10),
  category VARCHAR(30),
  is_vip_only BOOLEAN DEFAULT FALSE,
  max_members INTEGER DEFAULT 1000,
  is_active BOOLEAN DEFAULT TRUE,
  created_by BIGINT,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS room_members (
  room_id VARCHAR(50) REFERENCES rooms(id) ON DELETE CASCADE,
  user_id BIGINT REFERENCES users(id) ON DELETE CASCADE,
  joined_at TIMESTAMP DEFAULT NOW(),
  is_moderator BOOLEAN DEFAULT FALSE,
  PRIMARY KEY(room_id, user_id)
);

CREATE TABLE IF NOT EXISTS room_messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  room_id VARCHAR(50) REFERENCES rooms(id) ON DELETE CASCADE,
  user_id BIGINT REFERENCES users(id) ON DELETE CASCADE,
  message_type VARCHAR(20) DEFAULT 'text',
  content TEXT,
  file_id TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

-- ━━━━━━━━━━━━━━━━━━━━━━━━
-- STORIES
-- ━━━━━━━━━━━━━━━━━━━━━━━━
CREATE TABLE IF NOT EXISTS stories (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id BIGINT REFERENCES users(id) ON DELETE CASCADE,
  story_type VARCHAR(20) DEFAULT 'photo',
  file_id TEXT,
  caption TEXT,
  mood VARCHAR(30),
  views INTEGER DEFAULT 0,
  expires_at TIMESTAMP DEFAULT (NOW() + INTERVAL '24 hours'),
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS story_reactions (
  story_id UUID REFERENCES stories(id) ON DELETE CASCADE,
  user_id BIGINT REFERENCES users(id) ON DELETE CASCADE,
  reaction VARCHAR(10),
  created_at TIMESTAMP DEFAULT NOW(),
  PRIMARY KEY(story_id, user_id)
);

-- ━━━━━━━━━━━━━━━━━━━━━━━━
-- GIFTS
-- ━━━━━━━━━━━━━━━━━━━━━━━━
CREATE TABLE IF NOT EXISTS gifts_sent (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  from_user_id BIGINT REFERENCES users(id) ON DELETE CASCADE,
  to_user_id BIGINT REFERENCES users(id) ON DELETE CASCADE,
  gift_type VARCHAR(30) NOT NULL,
  message TEXT,
  coins_cost INTEGER NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

-- ━━━━━━━━━━━━━━━━━━━━━━━━
-- FRIENDS & SOCIAL
-- ━━━━━━━━━━━━━━━━━━━━━━━━
CREATE TABLE IF NOT EXISTS friends (
  user_id BIGINT REFERENCES users(id) ON DELETE CASCADE,
  friend_id BIGINT REFERENCES users(id) ON DELETE CASCADE,
  status VARCHAR(20) DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT NOW(),
  PRIMARY KEY(user_id, friend_id)
);

CREATE TABLE IF NOT EXISTS followers (
  follower_id BIGINT REFERENCES users(id) ON DELETE CASCADE,
  following_id BIGINT REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMP DEFAULT NOW(),
  PRIMARY KEY(follower_id, following_id)
);

CREATE TABLE IF NOT EXISTS blocked_users (
  user_id BIGINT REFERENCES users(id) ON DELETE CASCADE,
  blocked_id BIGINT REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMP DEFAULT NOW(),
  PRIMARY KEY(user_id, blocked_id)
);

-- ━━━━━━━━━━━━━━━━━━━━━━━━
-- ACHIEVEMENTS
-- ━━━━━━━━━━━━━━━━━━━━━━━━
CREATE TABLE IF NOT EXISTS achievements (
  id VARCHAR(50) PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  description TEXT,
  emoji VARCHAR(10),
  category VARCHAR(30),
  required_value INTEGER DEFAULT 1,
  reward_coins INTEGER DEFAULT 0,
  reward_gems INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS user_achievements (
  user_id BIGINT REFERENCES users(id) ON DELETE CASCADE,
  achievement_id VARCHAR(50) REFERENCES achievements(id) ON DELETE CASCADE,
  progress INTEGER DEFAULT 0,
  completed_at TIMESTAMP,
  is_completed BOOLEAN DEFAULT FALSE,
  PRIMARY KEY(user_id, achievement_id)
);

-- ━━━━━━━━━━━━━━━━━━━━━━━━
-- STATS
-- ━━━━━━━━━━━━━━━━━━━━━━━━
CREATE TABLE IF NOT EXISTS user_stats (
  user_id BIGINT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  total_matches INTEGER DEFAULT 0,
  total_messages INTEGER DEFAULT 0,
  total_chat_minutes INTEGER DEFAULT 0,
  total_gifts_sent INTEGER DEFAULT 0,
  total_gifts_received INTEGER DEFAULT 0,
  total_likes_sent INTEGER DEFAULT 0,
  total_likes_received INTEGER DEFAULT 0,
  total_referrals INTEGER DEFAULT 0,
  popularity_score INTEGER DEFAULT 0,
  followers_count INTEGER DEFAULT 0,
  following_count INTEGER DEFAULT 0,
  friends_count INTEGER DEFAULT 0,
  updated_at TIMESTAMP DEFAULT NOW()
);

-- ━━━━━━━━━━━━━━━━━━━━━━━━
-- EVENTS
-- ━━━━━━━━━━━━━━━━━━━━━━━━
CREATE TABLE IF NOT EXISTS events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title VARCHAR(100) NOT NULL,
  description TEXT,
  emoji VARCHAR(10),
  event_type VARCHAR(30),
  reward_coins INTEGER DEFAULT 0,
  reward_gems INTEGER DEFAULT 0,
  starts_at TIMESTAMP,
  ends_at TIMESTAMP,
  max_participants INTEGER,
  is_active BOOLEAN DEFAULT TRUE,
  created_by BIGINT,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS event_participants (
  event_id UUID REFERENCES events(id) ON DELETE CASCADE,
  user_id BIGINT REFERENCES users(id) ON DELETE CASCADE,
  joined_at TIMESTAMP DEFAULT NOW(),
  reward_claimed BOOLEAN DEFAULT FALSE,
  PRIMARY KEY(event_id, user_id)
);

-- ━━━━━━━━━━━━━━━━━━━━━━━━
-- REPORTS & MODERATION
-- ━━━━━━━━━━━━━━━━━━━━━━━━
CREATE TABLE IF NOT EXISTS reports (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  reporter_id BIGINT REFERENCES users(id) ON DELETE CASCADE,
  reported_id BIGINT REFERENCES users(id) ON DELETE CASCADE,
  reason VARCHAR(50) NOT NULL,
  description TEXT,
  status VARCHAR(20) DEFAULT 'pending',
  reviewed_by BIGINT,
  reviewed_at TIMESTAMP,
  action_taken VARCHAR(50),
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS admin_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  admin_id BIGINT NOT NULL,
  action VARCHAR(50) NOT NULL,
  target_user_id BIGINT,
  details TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

-- ━━━━━━━━━━━━━━━━━━━━━━━━
-- REFERRALS
-- ━━━━━━━━━━━━━━━━━━━━━━━━
CREATE TABLE IF NOT EXISTS referrals (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  referrer_id BIGINT REFERENCES users(id) ON DELETE CASCADE,
  referred_id BIGINT REFERENCES users(id) ON DELETE CASCADE UNIQUE,
  reward_given BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT NOW()
);

-- ━━━━━━━━━━━━━━━━━━━━━━━━
-- USER SESSIONS / STATE
-- ━━━━━━━━━━━━━━━━━━━━━━━━
CREATE TABLE IF NOT EXISTS user_sessions (
  user_id BIGINT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  state VARCHAR(50) DEFAULT 'idle',
  state_data JSONB DEFAULT '{}',
  matched_with BIGINT,
  current_room VARCHAR(50),
  match_id UUID,
  updated_at TIMESTAMP DEFAULT NOW()
);

-- ━━━━━━━━━━━━━━━━━━━━━━━━
-- LIVE STREAMS
-- ━━━━━━━━━━━━━━━━━━━━━━━━
CREATE TABLE IF NOT EXISTS live_streams (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  host_id BIGINT REFERENCES users(id) ON DELETE CASCADE,
  title VARCHAR(100),
  category VARCHAR(30),
  viewer_count INTEGER DEFAULT 0,
  follower_count INTEGER DEFAULT 0,
  gifts_received INTEGER DEFAULT 0,
  is_live BOOLEAN DEFAULT TRUE,
  started_at TIMESTAMP DEFAULT NOW(),
  ended_at TIMESTAMP
);

-- ━━━━━━━━━━━━━━━━━━━━━━━━
-- VOICE ROOMS
-- ━━━━━━━━━━━━━━━━━━━━━━━━
CREATE TABLE IF NOT EXISTS voice_rooms (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(100),
  category VARCHAR(30),
  host_id BIGINT REFERENCES users(id) ON DELETE CASCADE,
  participant_count INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  is_vip_only BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT NOW()
);

-- ━━━━━━━━━━━━━━━━━━━━━━━━
-- NOTIFICATIONS
-- ━━━━━━━━━━━━━━━━━━━━━━━━
CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id BIGINT REFERENCES users(id) ON DELETE CASCADE,
  type VARCHAR(50),
  title VARCHAR(100),
  message TEXT,
  is_read BOOLEAN DEFAULT FALSE,
  data JSONB DEFAULT '{}',
  created_at TIMESTAMP DEFAULT NOW()
);

-- ━━━━━━━━━━━━━━━━━━━━━━━━
-- DEFAULT ROOMS SEED
-- ━━━━━━━━━━━━━━━━━━━━━━━━
INSERT INTO rooms (id, name, description, emoji, category) VALUES
  ('dating', 'Dating Room', 'Find your perfect match here', '❤️', 'dating'),
  ('gaming', 'Gaming Room', 'Talk games, play together', '🎮', 'gaming'),
  ('music', 'Music Room', 'Share your favorite tracks', '🎵', 'music'),
  ('fun', 'Fun Room', 'Jokes, memes and good vibes', '😂', 'fun'),
  ('night', 'Late Night Chat', 'Night owls only', '🌙', 'casual')
ON CONFLICT (id) DO NOTHING;

-- ━━━━━━━━━━━━━━━━━━━━━━━━
-- DEFAULT ACHIEVEMENTS SEED
-- ━━━━━━━━━━━━━━━━━━━━━━━━
INSERT INTO achievements (id, name, description, emoji, category, required_value, reward_coins, reward_gems) VALUES
  ('first_match', 'First Match', 'Get your very first match', '🎯', 'matching', 1, 50, 2),
  ('chat_100', 'Chatterbox', 'Send 100 messages', '💬', 'chat', 100, 100, 5),
  ('chat_1000', 'Message Master', 'Send 1000 messages', '📨', 'chat', 1000, 500, 20),
  ('match_10', 'Social Butterfly', 'Complete 10 matches', '🦋', 'matching', 10, 200, 10),
  ('match_100', 'Match King', 'Complete 100 matches', '👑', 'matching', 100, 1000, 50),
  ('gift_10', 'Generous Soul', 'Send 10 gifts', '🎁', 'gifts', 10, 150, 8),
  ('gift_100', 'Top Gifter', 'Send 100 gifts', '💎', 'gifts', 100, 750, 35),
  ('daily_7', 'Week Warrior', 'Login 7 days in a row', '🔥', 'streak', 7, 200, 10),
  ('daily_30', 'Month Master', 'Login 30 days in a row', '🌟', 'streak', 30, 1000, 50),
  ('referral_5', 'Recruiter', 'Refer 5 friends', '👥', 'referrals', 5, 300, 15),
  ('referral_50', 'Ambassador', 'Refer 50 friends', '🏆', 'referrals', 50, 2000, 100),
  ('vip_first', 'Elite Member', 'Get your first VIP subscription', '💠', 'vip', 1, 0, 25),
  ('explore_global', 'Global Explorer', 'Explore users from 10 countries', '🌍', 'explore', 10, 200, 10),
  ('room_join_5', 'Room Hopper', 'Join 5 different rooms', '🚪', 'rooms', 5, 100, 5),
  ('story_10', 'Story Teller', 'Post 10 stories', '📸', 'stories', 10, 150, 8)
ON CONFLICT (id) DO NOTHING;

-- ━━━━━━━━━━━━━━━━━━━━━━━━
-- INDEXES FOR PERFORMANCE
-- ━━━━━━━━━━━━━━━━━━━━━━━━
CREATE INDEX IF NOT EXISTS idx_users_last_active ON users(last_active);
CREATE INDEX IF NOT EXISTS idx_profiles_gender ON profiles(gender);
CREATE INDEX IF NOT EXISTS idx_profiles_country ON profiles(country);
CREATE INDEX IF NOT EXISTS idx_profiles_complete ON profiles(is_profile_complete);
CREATE INDEX IF NOT EXISTS idx_active_matches_users ON active_matches(user1_id, user2_id);
CREATE INDEX IF NOT EXISTS idx_match_queue_type ON match_queue(match_type, gender_pref);
CREATE INDEX IF NOT EXISTS idx_stories_expires ON stories(expires_at);
CREATE INDEX IF NOT EXISTS idx_transactions_user ON transactions(user_id, created_at);
CREATE INDEX IF NOT EXISTS idx_room_messages_room ON room_messages(room_id, created_at);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, is_read);
CREATE INDEX IF NOT EXISTS idx_vip_active ON vip_subscriptions(user_id, is_active);
