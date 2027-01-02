import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { Server as SocketIOServer } from 'socket.io';
import { config } from './config.js';
import { db } from './db/store.js';
import { apiRouter } from './routes/api.js';
import { roomManager } from './engine/roomManager.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const clientDistPath = path.resolve(__dirname, '../../client/dist');

async function bootstrap() {
  await db.init();

  const app = express();
  const server = http.createServer(app);

  app.use(helmet({ contentSecurityPolicy: false, crossOriginEmbedderPolicy: false }));
  app.use(
    cors({
      origin: config.clientOrigin === '*' ? true : config.clientOrigin.split(',').map((s) => s.trim()),
      credentials: true,
    })
  );
  app.use(express.json({ limit: '512kb' }));

  app.use('/api', apiRouter);

  // Serve built client bundle in production
  if (fs.existsSync(clientDistPath)) {
    app.use(express.static(clientDistPath));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api') || req.path.startsWith('/socket.io')) return next();
      res.sendFile(path.join(clientDistPath, 'index.html'));
    });
  }

  const io = new SocketIOServer(server, {
    cors: {
      origin: config.clientOrigin === '*' ? true : config.clientOrigin.split(',').map((s) => s.trim()),
      credentials: true,
    },
    pingInterval: 15000,
    pingTimeout: 25000,
  });

  roomManager.attach(io);
  app.set('io', io);

  // Per-player real-time live sync channel (`user:<profileId>`) for instant invites,
  // online/playing updates, tournaments, Admin Arko blessings, popup messages, and bans!
  io.on('connection', (socket) => {
    socket.on('presence:join', ({ profileId, screen = 'home', inMatch = false, matchSummary = '' } = {}) => {
      const pid = String(profileId || '').trim();
      if (!pid || pid.startsWith('__arko_')) return;
      if (socket.data.profileId && socket.data.profileId !== pid) {
        socket.leave(`user:${socket.data.profileId}`);
      }
      socket.data.profileId = pid;
      socket.join(`user:${pid}`);
      db.recordPresence(pid, { screen, inMatch, matchSummary });
      io.emit('presence:changed', { profileId: pid, status: inMatch ? 'playing' : 'online', screen });
    });
    socket.on('disconnect', () => {
      const pid = socket.data.profileId;
      if (!pid) return;
      io.emit('presence:changed', { profileId: pid, status: 'offline' });
    });
  });

  server.listen(config.port, '0.0.0.0', () => {
    console.log(`\n🏏 Cricket: Classroom Edition Server running on http://localhost:${config.port}`);
    console.log(`   DB mode: ${db.getDbMode()}`);
  });
}

bootstrap().catch((err) => {
  console.error('[BOOT] Fatal startup error:', err);
  process.exit(1);
});
