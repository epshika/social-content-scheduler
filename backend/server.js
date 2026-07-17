require('dotenv').config();
const path = require('path');
const http = require('http');
const express = require('express');
const cors = require('cors');

const { connectDB } = require('./src/config/db');
const { createRedisConnection } = require('./src/config/redis');
const { initSocket, emitPostStatus } = require('./src/sockets/index');
const { STATUS_CHANNEL } = require('./src/queues/statusChannel');

const authRoutes = require('./src/routes/auth');
const workspaceRoutes = require('./src/routes/workspaces');
const accountRoutes = require('./src/routes/accounts');
const postRoutes = require('./src/routes/posts');
const mediaRoutes = require('./src/routes/media');

const app = express();
const server = http.createServer(app);

app.use(cors({ origin: process.env.CLIENT_URL || '*' }));
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.get('/health', (req, res) => res.json({ ok: true, service: 'social-content-scheduler-api' }));

app.use('/api/auth', authRoutes);
app.use('/api/workspaces', workspaceRoutes);
app.use('/api/accounts', accountRoutes);
app.use('/api/posts', postRoutes);
app.use('/api/media', mediaRoutes);

// Centralized error handler.
app.use((err, req, res, next) => {
  console.error(err);
  if (err.message && err.message.includes('Unsupported file type')) {
    return res.status(400).json({ error: err.message });
  }
  res.status(500).json({ error: 'Internal server error' });
});

const PORT = process.env.PORT || 4000;

async function start() {
  await connectDB();

  initSocket(server, process.env.CLIENT_URL);

  // Bridge: the worker process publishes status events on Redis; this
  // process subscribes and re-broadcasts them to the relevant dashboard
  // clients via Socket.IO, since the API and worker don't share memory.
  const subscriber = createRedisConnection();
  await subscriber.subscribe(STATUS_CHANNEL);
  subscriber.on('message', (channel, message) => {
    if (channel !== STATUS_CHANNEL) return;
    try {
      const { workspaceId, ...payload } = JSON.parse(message);
      emitPostStatus(workspaceId, payload);
    } catch (err) {
      console.error('[socket-bridge] failed to parse status message', err);
    }
  });

  server.listen(PORT, () => console.log(`[api] listening on http://localhost:${PORT}`));
}

start().catch((err) => {
  console.error('[api] failed to start', err);
  process.exit(1);
});
