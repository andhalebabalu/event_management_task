import { Server } from 'socket.io';
import { authenticate } from './services/sessions.js';

let io;
const room = (sessionId) => `session:${sessionId}`;

/** Every tab of a login joins that session's room, so ending the session reaches all of them. */
export const startRealtime = (httpServer) => {
  io = new Server(httpServer, { serveClient: false });
  io.use(async (socket, next) => {
    try {
      socket.data.token = socket.handshake.auth.token;
      socket.data.sessionId = (await authenticate(socket.data.token)).id;
      next();
    } catch (err) {
      next(Object.assign(new Error(err.message), { data: { code: err.code, message: err.message, ...err.extra } }));
    }
  });
  io.on('connection', async (socket) => {
    await socket.join(room(socket.data.sessionId));
    // The session may have ended between the handshake check and joining the room.
    try {
      await authenticate(socket.data.token);
    } catch (err) {
      socket.emit('session:ended', { code: err.code, message: err.message, ...err.extra });
      socket.disconnect();
    }
  });
  return io;
};

export const notifySessionEnded = (sessionId, payload) => {
  io?.to(room(sessionId)).emit('session:ended', payload);
  io?.in(room(sessionId)).disconnectSockets();
};
