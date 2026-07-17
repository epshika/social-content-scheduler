const { Server } = require('socket.io');

let io = null;

function initSocket(httpServer, clientUrl) {
  io = new Server(httpServer, {
    cors: { origin: clientUrl || '*', methods: ['GET', 'POST'] },
  });

  io.on('connection', (socket) => {
    // The client joins the room for whichever workspace it's currently viewing.
    socket.on('workspace:join', (workspaceId) => {
      socket.join(`workspace:${workspaceId}`);
    });

    socket.on('workspace:leave', (workspaceId) => {
      socket.leave(`workspace:${workspaceId}`);
    });
  });

  return io;
}

/**
 * Called from the worker process's Redis pub/sub bridge, or directly from
 * the API when a job is enqueued, to push realtime status to the dashboard.
 */
function emitPostStatus(workspaceId, payload) {
  if (!io) return;
  io.to(`workspace:${workspaceId}`).emit('post:status', payload);
}

function getIO() {
  return io;
}

module.exports = { initSocket, emitPostStatus, getIO };
