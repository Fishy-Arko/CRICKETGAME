# ARKO Cricket: Classroom Edition

A 3D classroom cricket game built with **React, Vite, Tailwind CSS, Three.js / React Three Fiber, Node.js, Express, Socket.IO, and Supabase PostgreSQL** (with automatic local JSON fallback so it runs out of the box).

## Highlights

- **Real 3D Classroom Cricket Ground**: Live green slate **Blackboard Scoreboard** (`CanvasTexture`), wooden desks and benches ringing the boundary, tall sunlit windows, spinning ceiling fans, bunting, wooden pitch with popping creases, flying stumps/bails on wickets, cheering student spectators, articulated 3D batsman/bowler/fielders/umpire, and dynamic broadcast/batting/bowler/blackboard cameras.
- **Full 5-Over Match Engine (Server-Authoritative)**: 2 innings, max 10 wickets, 30 legal deliveries per innings, extras (Wides & No Balls), run-outs, prediction bonuses, interactive timing meter, automatic innings switch, target & RRR calculation, MVP award, and full innings-by-innings scorecards.
- **8 Deliveries & 5 Shots**: Googly, Inswing, Outswing, Bouncer, Yorker, Leg Spin, Off Spin, Slower Ball vs Defend, Single, Double, Four, Six.
- **Real-Time Multiplayer (Socket.IO)**: Unique 6-character room codes, secret simultaneous move locking & reveal, duplicate-move prevention, session-token reconnection, live reactions, and synchronized match state.
- **Intelligent Adaptive AI**: Easy, Medium, Hard, and Legendary difficulties that learn your shot/delivery habits and adapt to required run rate, wickets, and death overs.
- **Player Cards & Custom Player Studio**: Common, Rare, Epic, and Legendary original fictional players, custom avatar builder, rating sliders, and squad builder.
- **Classroom Shop & Secret GODARKO Legendary Vault**: Card packs, batting/bowling abilities, golden bat/neon ball cosmetics, 4 switchable 3D classroom themes, and the server-verified GODARKO legendary unlock code vault (zero plaintext secret code exposed in client bundles or public APIs).
- **Procedural Web Audio SFX**: Bat crack, pitch bounce, stump shatter, crowd cheers, coin flip, victory fanfare, and GODARKO thunder/chord fanfare.

## Quick Start

```bash
# 1. Install dependencies (already done if run by setup)
npm run install:all

# 2. Start backend server (port 3001)
npm run dev:server

# 3. Start frontend dev server (port 5173)
npm run dev:client
```

Open `http://localhost:5173` on desktop, tablet, or mobile (same Wi-Fi network for cross-device multiplayer).

## Production Build

```bash
npm run build
npm start
```

The Express server automatically serves `client/dist` alongside `/api` and `/socket.io`.

## Supabase PostgreSQL Setup (Optional)

1. Run [`supabase/schema.sql`](supabase/schema.sql) in your Supabase SQL Editor.
2. Copy `.env.example` to `.env` and fill in `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`.
3. Restart the server. Without those variables, the server automatically persists profiles, custom cards, and match history in `server/data/arko_db.json`.

## Running Tests

```bash
npm test
```

## Security Notes

- The server validates every delivery, shot, timing value, room membership, duplicate move, and GODARKO unlock status authoritatively.
- The GODARKO unlock code is verified strictly server-side using a salted SHA-256 digest and `crypto.timingSafeEqual` with rate limiting—never shipped to client JavaScript or returned by any API endpoint.
"# CRICKETGAME" 
