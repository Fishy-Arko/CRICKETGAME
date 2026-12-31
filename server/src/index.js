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

  server.listen(config.port, '0.0.0.0', () => {
    console.log(`\n🏏 ARKO Cricket Classroom Server running on http://localhost:${config.port}`);
    console.log(`   DB mode: ${db.getDbMode()}`);
  });
}

bootstrap().catch((err) => {
  console.error('[BOOT] Fatal startup error:', err);
  process.exit(1);
});
