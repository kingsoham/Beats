# BentoBeats — Full-Stack MERN Music Streaming App

A colorful, light-mode **Bento Grid** music streaming web application built with **MongoDB, Express, React (Vite + Tailwind CSS + Zustand), and Node.js**.

## Highlights

- **Colorful Light Bento Grid UI**: Modular pastel-bright Bento tiles (`Coral Punch`, `Mint Fizz`, `Buttercream`, `Sky Pop`, `Lilac Haze`) on a warm `#F6F4EE` canvas with responsive desktop/mobile layout.
- **JWT Auth & Security**: Signup, login, logout with `bcryptjs` password hashing, `helmet`, rate limiting, and strict playlist ownership checks.
- **AI DJ & Taste Analysis** (`/api/ai/next-tracks`, `/api/ai/taste-profile`):
  - Analyzes the active song's emotional vibe (`Heartbreak & Breakup`, `Romantic & Love`, `Chill & Lo-Fi`, `Party & Hype`, `Retro & Synth`) and your listening history/favorites so the next queued tracks continue the same mood.
  - Works out of the box with a built-in mood & taste engine, with optional **Gemini API** (`GEMINI_API_KEY`) enhancement.
- **Full-Track Audio Streaming (No API Key Required)**:
  - Streams full-length (up to 320 kbps) audio directly through the browser's HTML5 `<audio>` element via **JioSaavn** (decrypted server-side with `node-forge`), cached in MongoDB `TrackCache` with a TTL index.
  - Falls back to curated local tracks automatically if JioSaavn is unreachable.
- **Persistent Bento Player & Queue**: Play/pause, seek, volume/mute, shuffle, repeat (`off` / `all` / `one`), play next, add to queue, and reorder queue.
- **Library, Playlists & Recommendations**: Favorites, color-coded playlists (create, rename, delete, add/remove/reorder tracks), play history, 7-day listening stats, and personalized recommendations.

## Architecture

```mermaid
flowchart LR
  React["React + Vite + Zustand (Bento Grid UI)"] -->|REST + JWT| Express["Express API Server"]
  Express --> Auth["JWT + bcryptjs Auth"]
  Express --> Mongo["MongoDB / Mongoose (Users, Playlists, Favorites, History, TrackCache)"]
  Express --> Proxy["Music Provider Service (JioSaavn 320kbps + Fallback)"]
  Proxy -->|Audio URL| Audio["Browser HTML5 Audio Element"]
```

## Quick Start (Local Development)

1. **Install dependencies**:
   ```bash
   npm --prefix server install
   npm --prefix client install
   ```

2. **Configure environment** (`server/.env`):
   - Leave `MONGODB_URI` empty in local dev to auto-boot an in-memory MongoDB (`mongodb-memory-server`), or paste your MongoDB Atlas / local MongoDB connection string.

3. **Run backend & frontend** (in two terminals):
   ```bash
   npm run dev:server
   npm run dev:client
   ```
   Open `http://localhost:5173`.

## Testing & Build

- **Run backend API tests (Jest + Supertest)**:
  ```bash
  npm test
  ```
- **Build frontend for production**:
  ```bash
  npm run build
  ```

## API Endpoints

- `POST /api/auth/signup`, `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/logout`
- `GET /api/music/search?q=&genre=&limit=`, `GET /api/music/discover`, `GET /api/music/stream/:trackId`
- `GET /api/favorites`, `POST /api/favorites/toggle`, `DELETE /api/favorites/:trackId`
- `GET /api/playlists`, `POST /api/playlists`, `GET/PATCH/DELETE /api/playlists/:id`
- `POST /api/playlists/:id/tracks`, `DELETE /api/playlists/:id/tracks/:trackId`, `PUT /api/playlists/:id/reorder`
- `GET /api/history`, `POST /api/history`, `GET /api/history/stats`

## Deployment (Free Tier)

- **Database**: MongoDB Atlas M0 free tier -> set `MONGODB_URI` on Render.
- **Backend (Render)**: Web Service rooted at `server/`, build command `npm install`, start command `npm start`. Set `JWT_SECRET`, `MONGODB_URI`, and `CLIENT_ORIGIN`.
- **Frontend (Vercel)**: Project rooted at `client/`, build command `npm run build`, output `dist`. Set `VITE_API_URL` to your Render service URL.
