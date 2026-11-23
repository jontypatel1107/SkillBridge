# SkillBridge

**Learn something new from someone nearby.** SkillBridge is a full-stack skill-sharing marketplace that connects learners with mentors, lets them find and book sessions (online or in person), chat in real time, meet over video, and stay motivated with a gamified learning experience.

The repository contains two cooperating TypeScript applications:

- **`backend/`** — an Express REST + Socket.IO API backed by MongoDB.
- **`frontend/`** — an Expo / React Native mobile app for iOS and Android.

---

## Table of Contents

- [Why SkillBridge?](#why-skillbridge)
- [Features](#features)
- [Architecture](#architecture)
- [Repository Layout](#repository-layout)
- [Tech Stack](#tech-stack)
- [Getting Started](#getting-started)
- [API Overview](#api-overview)
- [Realtime Events](#realtime-events)
- [Data Models](#data-models)
- [How It Works](#how-it-works)
- [Deployment](#deployment)
- [Current Limitations](#current-limitations)
- [Contributing](#contributing)

---

## Why SkillBridge?

Finding a good mentor is usually hard: relevant skills are scattered across platforms, scheduling is manual, and there is little continuity between discovering someone, talking to them, and actually learning from them. SkillBridge puts the whole journey in one mobile app:

1. **Discover** people who teach what you want to learn — including mentors near you on a map.
2. **Evaluate** them through profiles, skills, ratings, reviews, level and badges.
3. **Book** a session with a chosen duration and mode (online or offline, with a map location picker).
4. **Talk** through real-time chat with delivery, typing, read and online-presence indicators.
5. **Meet** in a video room or at the agreed place, then leave a review.
6. **Grow** with XP, streaks, levels, badges and a community leaderboard.
7. **Plan** a custom learning roadmap with the help of Gemini AI.

Mentors can list and manage their own skills, confirm or complete bookings, and build a reputation. Admins can verify mentors, suspend users and view analytics.

---

## Features

### Learner & mentor marketplace

- Role-based signup as a **student** or **mentor**.
- Searchable skill catalog with categories such as development, AI, music, fitness, design, business, photography, cooking and languages.
- Rich skill listings with price, tags, description and active/inactive state.
- Mentor profiles with bio, languages, interests, skills, rating, level, badges and location.
- Nearby-mentor discovery using MongoDB geospatial queries (`2dsphere`) and the device's location.
- Follow/unfollow users and browse public profiles.

### Bookings, reviews and maps

- Book a session with online/offline mode, date, time and duration.
- Pick an offline meeting point with an interactive map (geocoding search, current location, confirm/cancel).
- Role-aware booking lifecycle: pending → confirmed → completed, with cancellation, expiry and reasons.
- Notifications on booking, message, review, follow, badge and level events.
- One review per completed booking, with a 1–5 star rating and comment.
- Booking history with status filters and polling, plus detailed booking screens.

### Communication

- JWT-authenticated Socket.IO chat: send text/images, receive new messages, typing indicators, read receipts and presence.
- Conversation list grouped by Today / Yesterday / Earlier with unread counts.
- Daily.co video calls both from chat and from a booked session (Daily Prebuilt inside a WebView).
- Email OTP flows for password reset and email verification (emails are logged to the console when SMTP is not configured).

### AI-assisted learning

- Generate a personalised **learning roadmap** with a selectable duration of 30–365 days.
- View saved roadmaps as an expandable week-by-week plan with daily tasks, resources and milestones.
- AI mentor recommendations and skill suggestions.

### Gamification and personalisation

- XP for completed sessions, positive reviews and daily activity, with streak tracking.
- Six unlockable badges (for example `first_session`, `first_mentor`, `ten_sessions`, `community_hero`).
- Levels: Beginner, Explorer, Skilled and Expert.
- Leaderboard, profile gamification card and avatar uploads.
- Light/dark theme with Inter and Fraunces typography, gradients, animations and haptics.

### Administration

- List users, verify mentors, suspend accounts and read analytics through admin-only endpoints.

---

## Architecture

```
                       ┌───────────────────────────────┐
                       │  Expo / React Native mobile   │
                       │  app (iOS, Android, Expo Go)  │
                       └───────────┬───────────┬───────┘
                                   │ HTTPS     │ WebSocket
                        REST (RTK  │           │  Socket.IO
                        Query)     │           │  (chat, presence)
                                   ▼           ▼
                       ┌───────────────────────────────┐
                       │  Express 4 API  (/api)        │
                       │  JWT auth · Zod · rate limits │
                       │  Helmet · CORS · sanitisation │
                       └───┬───────────┬───────────┬───┘
                           │           │           │
                           ▼           ▼           ▼
                    ┌──────────┐ ┌──────────┐ ┌──────────────┐
                    │ MongoDB  │ │ Gemini   │ │ Daily.co     │
                    │ Mongoose │ │ API      │ │ video rooms  │
                    └──────────┘ └──────────┘ └──────────────┘
```

The API follows a conventional layered structure: routes → middleware (auth, validation, rate limiting) → controllers → models/services. Responses use a consistent envelope: `{ "success": true, "data": ... }` or `{ "success": false, "message": ... }`.

The mobile app uses Redux Toolkit for global state and RTK Query for server data. It authenticates with JWTs stored in `expo-secure-store`, automatically refreshes expired access tokens, and discovers the backend host at runtime so a physical device keeps working when the development machine's IP address changes.

---

## Repository Layout

```
SkillBridge/
├── backend/                  # Express API (TypeScript)
│   ├── .env.example          # Backend configuration template
│   └── src/
│       ├── app.ts            # Express middleware and route mounting
│       ├── server.ts         # Mongo connection, HTTP and Socket.IO bootstrap
│       ├── config/           # Environment parsing
│       ├── controllers/      # Request handlers (auth, bookings, chat, AI, ...)
│       ├── middleware/       # Auth, roles, validation, errors
│       ├── models/           # Mongoose schemas
│       ├── routes/           # /api route modules
│       ├── services/         # Email, Gemini, Daily.co, gamification
│       ├── socket/           # Socket.IO authentication and event handlers
│       ├── utils/            # JWT, API responses, helpers
│       └── validators/       # Zod schemas
└── frontend/                 # Expo mobile app (TypeScript)
    ├── App.tsx               # Providers, fonts, root navigator
    ├── app.json / eas.json   # Expo and EAS Build configuration
    ├── .env.example          # Optional explicit API/socket URLs
    └── src/
        ├── components/       # Reusable UI primitives
        ├── config/           # Runtime server discovery
        ├── hooks/            # Presence, typed Redux hooks
        ├── navigation/       # Root, auth and tab/stack navigators
        ├── redux/            # Store, slices and RTK Query API slices
        ├── screens/          # Auth, home, skills, bookings, chat, AI, profile...
        ├── services/         # Socket.IO client
        ├── theme/            # Design tokens, themes, fonts, gradients
        ├── types/            # Shared TypeScript types
        └── utils/            # Token storage, dates, maps, haptics
```

There is intentionally no root package manager workspace: each project has its own `package.json`, lockfile, `.gitignore` and README.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| Mobile | Expo SDK 54, React Native 0.81, React 19, React Navigation 7, TypeScript 5.9 |
| Mobile state/data | Redux Toolkit, RTK Query, `expo-secure-store`, Socket.IO client |
| Mobile UX | React Hook Form + Zod, Reanimated, Gesture Handler, `react-native-maps`, WebView, Expo Location/Image Picker/Haptics/Linear Gradient, custom light/dark theme |
| API | Node.js, Express 4, TypeScript, Mongoose 8, Socket.IO 4 |
| API safety | JWT (access + rotating refresh), bcrypt, Zod validation, Helmet, CORS, `express-rate-limit`, `express-mongo-sanitize`, Morgan |
| Database | MongoDB (geospatial indexes, TTL index for OTPs) |
| External services | Google Gemini (`gemini-2.5-flash`), Daily.co video rooms, optional SMTP |
| Build/deploy | EAS Build (development, preview, production APK/app-bundle profiles), Render-hosted API |

---

## Getting Started

### Prerequisites

- Node.js with npm
- MongoDB (local instance or MongoDB Atlas)
- Expo Go on a physical device, or an Android emulator / iOS simulator
- Optional: a Gemini API key, a Daily.co API key and SMTP credentials

### 1. Clone the repository

```bash
git clone https://github.com/jontypatel1107/SkillBridge.git
cd SkillBridge
```

### 2. Configure and start the backend

```bash
cd backend
npm install
cp .env.example .env        # Windows: copy .env.example .env
```

Edit `backend/.env` at minimum:

```dotenv
NODE_ENV=development
PORT=5000
MONGO_URI=mongodb://localhost:27017/skillbridge
JWT_ACCESS_SECRET=replace_with_a_long_random_string
JWT_REFRESH_SECRET=replace_with_a_different_long_random_string
CLIENT_ORIGIN=http://localhost:19006
```

Then start the development server (it watches TypeScript files via `nodemon`):

```bash
npm run dev
```

Verify it is running at `http://localhost:5000/api/health`.

#### Backend environment variables

| Variable | Required | Default / notes |
| --- | --- | --- |
| `MONGO_URI` | Yes | MongoDB connection string. |
| `JWT_ACCESS_SECRET` | Yes | Long random secret for access tokens. |
| `JWT_REFRESH_SECRET` | Yes | A **different** long random secret for refresh tokens. |
| `NODE_ENV` | No | `development` (controls logging and cookie/security behaviour). |
| `PORT` | No | `5000`. |
| `JWT_ACCESS_EXPIRES_IN` | No | `15m`. |
| `JWT_REFRESH_EXPIRES_IN` | No | `30d`. |
| `CLIENT_ORIGIN` | No | `*` by default; set to your app/web origin for CORS. |
| `GEMINI_API_KEY` | No | Enables AI roadmap/chat-summary endpoints. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | No | Enables real OTP emails; otherwise codes are logged to the console. |
| `DAILY_API_KEY` | No | Enables video rooms. |
| `DAILY_BASE_URL` | No | `https://api.daily.co/v1`. |

Missing required variables cause startup to fail fast with a descriptive error.

### 3. Configure and start the mobile app

```bash
cd frontend
npm install
npx expo start
```

Scan the QR code with Expo Go, or press `a` / `i` for an emulator/simulator. The phone and computer must be on the same network for automatic discovery to work.

Leave the variables in `frontend/.env.example` unset during development. `src/config/serverUrl.ts` derives the Metro host from the bundle URL, probes likely hosts on port `5000`, scans the local subnet when needed, and caches the working API/socket URLs. Set them explicitly only for a fixed remote backend:

```dotenv
EXPO_PUBLIC_API_URL=http://192.168.1.10:5000/api
EXPO_PUBLIC_SOCKET_URL=http://192.168.1.10:5000
```

The API client retries failed requests, rotates tokens on `401`, and re-discovers the server after repeated network failures. Call `resetServerUrls()` from `src/config/serverUrl.ts` if a stale cached address ever needs clearing.

### 4. Try the main flow

1. Sign up with the **Mentor** role and publish a skill; sign up a second account as a **Student**.
2. Search/Explore skills, open a mentor profile and book a session (try the map picker for an offline session).
3. Confirm the booking as the mentor, then open chat or the video call from the booking or conversation screen.
4. Complete the booking and leave a review; check XP, badges and the leaderboard in the profile tab.
5. Generate a learning roadmap from the profile menu.

### Useful commands

| Directory | Command | Purpose |
| --- | --- | --- |
| `backend/` | `npm run dev` | Start API with nodemon |
| `backend/` | `npm run build` | Compile TypeScript to `dist/` |
| `backend/` | `npm start` | Run compiled API |
| `backend/` | `npm run lint` | Lint TypeScript sources |
| `frontend/` | `npx expo start` | Start Expo dev server |
| `frontend/` | `npm run android` / `npm run ios` | Build and launch natively |
| `frontend/` | `npm run typecheck` | Type-check without emitting |

---

## API Overview

All endpoints are prefixed with `/api`. Most write endpoints are validated with Zod and protected by rate limiting.

| Module | Endpoints | Access |
| --- | --- | --- |
| Health | `GET /health` | Public |
| Auth | `POST /auth/register`, `/auth/login`, `/auth/refresh`, `/auth/logout`, `/auth/forgot-password`, `/auth/verify-otp`, `/auth/reset-password`, `GET /auth/me`, `POST /auth/verify-email`, `/auth/confirm-email` | Mixed (see below) |
| Skills | `GET /skills`, `GET /skills/:id`, `GET /skills/mentor/mine`, `POST /skills`, `PATCH /skills/:id`, `DELETE /skills/:id` | Reads public; writes mentor/admin |
| Bookings | `POST /bookings`, `GET /bookings`, `GET /bookings/:id`, `PATCH /bookings/:id/status` | Authenticated |
| Users | `GET /users/nearby`, `GET /users/leaderboard`, `GET /users/me/gamification`, `GET /users/:username`, `PATCH /users/me`, `POST /users/me/avatar`, `POST /users/:id/follow`, `DELETE /users/:id/follow` | Profile reads public; rest authenticated |
| Reviews | `GET /reviews/mentor/:mentorId`, `POST /reviews` | Public read / authenticated write |
| Notifications | `GET /notifications`, `PATCH /notifications/read-all`, `PATCH /notifications/:id/read` | Authenticated |
| Chat | `GET /chat/conversations`, `GET /chat/conversations/:userId` | Authenticated |
| Meetings | `GET /meetings/:otherUserId`, `POST /meetings/:otherUserId/end`, `POST /meetings/booking/:bookingId/start` | Authenticated |
| AI | `POST /ai/roadmap`, `GET /ai/roadmap/mine`, `POST /ai/chat-summary`, `GET /ai/recommend-mentors`, `GET /ai/suggest-skills` | Authenticated |
| Admin | `GET /admin/users`, `PATCH /admin/users/:id/verify-mentor`, `PATCH /admin/users/:id/suspend`, `GET /admin/analytics` | Admin only |

Registration, login, refresh, OTP verification and password reset are public; `/auth/me`, logout and email confirmation require a bearer token. Protected routes expect:

```http
Authorization: Bearer <accessToken>
```

Access tokens last 15 minutes. Refresh tokens are stored hashed server-side, rotated on `/auth/refresh`, and revoked on logout or password reset.

---

## Realtime Events

Socket.IO connections authenticate with `auth: { token }` during the handshake. Each user joins a room named after their user ID, enabling direct messaging.

| Direction | Event | Payload / purpose |
| --- | --- | --- |
| Client → server | `message:send` | `{ recipientId, text?, imageUrl?, bookingId? }` |
| Client → server | `typing:start`, `typing:stop` | Signals typing to the recipient |
| Client → server | `message:read` | `{ otherUserId }` marks the conversation as read |
| Server → client | `message:new` | Delivered to sender and recipient; persists a `Message` |
| Server → client | `typing:start`, `typing:stop` | `{ userId }` |
| Server → client | `message:read` | `{ by }` |
| Server → client | `presence:online`, `presence:offline` | In-memory online tracking and UI indicators |

Offline recipients also receive a `new_message` notification.

---

## Data Models

| Model | Purpose / key fields |
| --- | --- |
| `User` | Identity and role (`student`/`mentor`/`admin`), profile, skills, interests, languages, GeoJSON location, rating, followers, verification/suspension, hashed password and refresh token, XP/level/streak/badges. |
| `Skill` | Mentor listing: title, category, description, hourly price, tags, active flag; text index for search. |
| `Booking` | Learner, mentor, skill, online/offline mode, schedule and duration, status, meeting URL, GeoJSON location, cancellation reason. |
| `Review` | One review per booking: reviewer, mentor, rating 1–5, comment. |
| `Message` | Chat message with optional booking/image, text up to 2000 characters and read timestamp. |
| `Notification` | Typed notifications (booking, message, review, follower, badge, level) with read state. |
| `LearningPlan` | Generated AI roadmap: goal, duration in days and weekly tasks/resources/milestones. |
| `Meeting` | Daily.co room for a booking or chat pair, with stable room name, URL, token and start/end times. |
| `Otp` | Six-digit email verification/reset codes with a 10-minute TTL index. |

---

## How It Works

### Authentication and resilience

Tokens are kept in `expo-secure-store`. On startup, the app rehydrates the session from storage, fetches `/auth/me`, and schedules a refresh before the access token expires. A single-flight refresh prevents duplicate requests when several queries hit a `401` at once; if it fails, tokens are cleared and the user is returned to the auth stack. The socket client refreshes its token on connection errors and re-discovers the server after repeated failures.

### Booking lifecycle

Legal transitions are `pending → confirmed | cancelled`, `confirmed → completed | cancelled` and `expired → completed | cancelled`. Only mentors/admins can confirm or complete, either party can cancel, and confirmed sessions past their end time auto-expire. Each transition creates notifications; completion awards XP, updates streaks and may unlock badges.

### Video meetings

`dailyClient.ts` creates and reuses Daily.co rooms with deterministic names: `skillbridge_<sorted user IDs>` for chat and `sb_booking_<booking ID>` for scheduled sessions. The mobile app opens Daily Prebuilt in a WebView, using the same flow for both entry points.

### AI features

`geminiClient.ts` calls Gemini's `generateContent` REST API in strict JSON mode (with a fallback model) for roadmap generation and chat summaries. Mentor recommendations and skill suggestions are scored from database data and do not require an API key.

### Local avatar uploads

Avatar images are posted to the API and written under `backend/public/avatars/`, served from `/avatars`. For a horizontally scaled or ephemeral deployment, replace this with object storage (for example S3 or Cloudinary).

---

## Deployment

- **API:** The production backend is deployed on Render at `https://skillbridge-cgy3.onrender.com` (REST base URL: `/api`). Configure the environment variables listed above in the hosting dashboard, run `npm run build`, then `npm start`. Set `CLIENT_ORIGIN` appropriately and provide a persistent MongoDB URI.
- **Mobile:** EAS Build profiles are defined in `frontend/eas.json`:
  - `development` — internal development client
  - `preview` — internal APK pointed at the production API
  - `production-apk` — production APK
  - `production` — store app-bundle (and non-simulator iOS build)

  Preview and production profiles inject `EXPO_PUBLIC_API_URL` and `EXPO_PUBLIC_SOCKET_URL` pointing to the Render deployment. Build with, for example, `eas build --profile production-apk --platform android`.

---

## Current Limitations

This is an actively evolving project. Known gaps include:

- No automated test suite yet.
- No payments or payouts; prices are informational.
- No push notifications (notifications are in-app only).
- No admin screens in the mobile app, although the admin API exists.
- The AI chat-summary, follow/unfollow and some admin endpoints are implemented in the API but not yet exposed in the app.
- Presence is held in server memory, so it is not shared across multiple API instances.
- Local avatar storage is not suitable for stateless/ephemeral hosting.
- The `backend/README.md` and `frontend/README.md` files predate several features and contain outdated "not included" notes; this root README reflects the current code.

---

## Contributing

1. Fork the repository and create a feature branch.
2. Make changes in `backend/` and/or `frontend/`, preserving each project's conventions.
3. Run `npm run lint` / `npm run build` in `backend/` and `npm run typecheck` in `frontend/`.
4. Open a pull request describing the change and any environment variables it adds.

Bug reports and feature ideas are welcome via GitHub issues.

---

## License

No license file has been added to this repository yet.
