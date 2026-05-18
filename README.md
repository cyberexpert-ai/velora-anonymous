# 🌌 Velora Anonymous
> **Premium Telegram Anonymous Chat & Dating Platform**
> *Anonymous Chat • Real Connections*

---

## 🚀 Features

| Feature | Description |
|---|---|
| 🔍 AI Matchmaking | Smart compatibility engine |
| ❤️ Dating Hub | Swipe, like, match system |
| 💬 Anonymous Rooms | Public group chat rooms |
| 🎤 Voice Rooms | Live audio hangouts |
| 📸 Stories | 24-hour story system |
| 🎮 Fun Zone | Games: Truth/Dare, Quiz, NHIE |
| 🧠 AI Assistant | Pickup lines, icebreakers, flirt |
| 🎁 Gift System | 8 premium virtual gifts |
| 💎 VIP System | 4 tiers: Silver/Gold/Royal/Supreme |
| 🪙 Economy | Coins, Gems, daily rewards |
| 🏆 Leaderboards | Global rankings |
| 📆 Events | Speed dating, double rewards |
| 🛡️ Safety | AI moderation + reporting |
| 👨‍💻 Admin Panel | Full moderation + analytics |

---

## 📋 Requirements

- Node.js 18+
- PostgreSQL database
- Telegram Bot Token ([@BotFather](https://t.me/BotFather))

---

## ⚙️ Setup

### 1. Clone & Install
```bash
git clone https://github.com/your-username/velora-anonymous.git
cd velora-anonymous
npm install
```

### 2. Configure Environment
```bash
cp .env.example .env
```

Edit `.env`:
```env
BOT_TOKEN=your_telegram_bot_token
ADMIN_IDS=your_telegram_user_id
DATABASE_URL=postgresql://user:pass@host:5432/velora_db
```

### 3. Start Bot
```bash
npm start
```

---

## 🌐 Deploy on Render

1. Push code to GitHub
2. Go to [render.com](https://render.com)
3. Click **New → Web Service**
4. Connect your GitHub repo
5. Add Environment Variables:
   - `BOT_TOKEN` → Your bot token
   - `ADMIN_IDS` → Your Telegram ID
   - `DATABASE_URL` → Auto-filled from Render PostgreSQL
6. **Build Command:** `npm install`
7. **Start Command:** `npm start`
8. Deploy!

---

## 👨‍💻 Admin Commands

| Command | Description |
|---|---|
| `/admin` | Open admin dashboard |
| `/broadcast <msg>` | Send message to all users |
| `/ban <id> [reason]` | Ban a user |
| `/unban <id>` | Unban a user |
| `/mute <id> [hours]` | Mute a user |
| `/unmute <id>` | Unmute a user |
| `/vipgrant <id> [level] [days]` | Grant VIP |
| `/coins <id> <amount>` | Add/remove coins |
| `/gems <id> <amount>` | Add/remove gems |
| `/user <id>` | Look up user details |
| `/astats` | Platform analytics |
| `/reports` | View pending reports |
| `/event <title>\|<desc>\|<coins>\|<gems>\|<hours>` | Create event |

---

## 🤖 User Commands

| Command | Feature |
|---|---|
| `/start` | Welcome & profile setup |
| `/match` | Start matching |
| `/profile` | View profile |
| `/dating` | Dating hub |
| `/rooms` | Anonymous rooms |
| `/vip` | VIP membership |
| `/wallet` | Wallet & economy |
| `/daily` | Daily bonus |
| `/refer` | Referral link |
| `/ai` | AI assistant |
| `/suggest` | Pickup lines |
| `/starter` | Icebreakers |
| `/events` | Active events |
| `/leaderboard` | Global rankings |
| `/stats` | My statistics |
| `/help` | Full command list |

---

## 💰 Economy

| Currency | Earning Ways | Usage |
|---|---|---|
| 🪙 Coins | Daily bonus, chat, referrals, games | Gifts, boosts |
| 💎 Gems | VIP bonus, received gifts, achievements | Premium items |
| 🎫 VIP Tokens | Promotions | VIP upgrades |

---

## 💎 VIP Plans

| Plan | Price | Key Benefits |
|---|---|---|
| 💠 Silver | ₹199/mo | Instant match, 50 skips, boost x2 |
| 🔥 Gold | ₹499/mo | Priority queue, unlimited skips, incognito |
| 👑 Royal | ₹999/mo | AI dating, boost x5, no ads |
| 🌌 Supreme | ₹1999/mo | DM anyone, revenue share, all features |

---

## 🏗️ Tech Stack

- **Runtime:** Node.js 18+
- **Framework:** Telegraf 4
- **Database:** PostgreSQL (via `pg`)
- **Hosting:** Render
- **Scheduler:** node-cron
- **Cache:** node-cache
- **Logging:** Winston

---

## 📁 Project Structure

```
velora-anonymous/
├── src/
│   ├── index.js              ← Main entry point
│   ├── config/
│   │   └── config.js         ← App configuration
│   ├── database/
│   │   ├── db.js             ← PostgreSQL connection
│   │   └── schema.sql        ← Full DB schema
│   ├── middleware/
│   │   ├── auth.js           ← User auth & ban check
│   │   ├── logger.js         ← Winston logger
│   │   └── rateLimit.js      ← Rate limiting
│   ├── handlers/
│   │   ├── startHandler.js   ← /start & profile setup
│   │   ├── profileHandler.js ← Profile view/edit
│   │   ├── matchHandler.js   ← Matching & chat relay
│   │   ├── featureHandlers.js← All features
│   │   └── adminHandler.js   ← Admin panel
│   ├── services/
│   │   ├── matchmaker.js     ← AI matching engine
│   │   └── economy.js        ← Economy & rewards
│   └── utils/
│       ├── keyboards.js      ← All UI keyboards
│       ├── messages.js       ← Message templates
│       ├── constants.js      ← App constants
│       └── helpers.js        ← Utility functions
├── .env.example
├── .gitignore
├── package.json
├── render.yaml
└── README.md
```

---

## 📞 Support

Built by **ClickDev** | Contact: @VeloraSupport

---

*© 2025 Velora Anonymous — All rights reserved*
