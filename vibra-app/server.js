const express = require('express');
const http = require('http');
const { WebSocketServer } = require('ws');
const path = require('path');

const app = express();
const server = http.createServer(app);
const wss = new WebSocketServer({ server });

app.use(express.static(path.join(__dirname, 'public')));

// rooms: Map<code, { clients: Set<ws>, createdAt: number }>
const rooms = new Map();

// Session duration: 2h30
const SESSION_MS = 2.5 * 60 * 60 * 1000;

function generateRoomCode() {
  let code;
  do { code = Math.floor(1000 + Math.random() * 9000).toString(); }
  while (rooms.has(code));
  return code;
}

// Clean expired rooms every 10 min
setInterval(() => {
  const now = Date.now();
  for (const [code, room] of rooms) {
    if (now - room.createdAt > SESSION_MS + 60000) {
      room.clients.forEach(c => {
        try { c.close(); } catch {}
      });
      rooms.delete(code);
    }
  }
}, 10 * 60 * 1000);

function broadcast(room, sender, msg) {
  const data = JSON.stringify(msg);
  room.clients.forEach(client => {
    if (client !== sender && client.readyState === 1) {
      client.send(data);
    }
  });
}

wss.on('connection', (ws) => {
  ws.isAlive = true;
  ws.roomCode = null;

  ws.on('pong', () => { ws.isAlive = true; });

  ws.on('message', (raw) => {
    let msg;
    try { msg = JSON.parse(raw); } catch { return; }

    switch (msg.type) {

      case 'ping':
        // Client keep-alive, just acknowledge
        ws.isAlive = true;
        break;

      case 'create': {
        const code = generateRoomCode();
        rooms.set(code, { clients: new Set([ws]), createdAt: Date.now() });
        ws.roomCode = code;
        ws.send(JSON.stringify({ type: 'created', code }));
        break;
      }

      case 'join': {
        const room = rooms.get(msg.code);
        if (!room) {
          ws.send(JSON.stringify({ type: 'error', message: 'Room introuvable' }));
          return;
        }
        if (room.clients.size >= 2) {
          ws.send(JSON.stringify({ type: 'error', message: 'Room pleine (2 max)' }));
          return;
        }
        room.clients.add(ws);
        ws.roomCode = msg.code;
        // Notify everyone they're paired
        const paired = JSON.stringify({ type: 'paired', code: msg.code });
        room.clients.forEach(c => { if (c.readyState === 1) c.send(paired); });
        break;
      }

      case 'rejoin': {
        // Reconnect to an existing room
        const room = rooms.get(msg.code);
        if (!room) {
          ws.send(JSON.stringify({ type: 'error', message: 'Room expirée' }));
          return;
        }
        // Remove dead connections
        for (const c of room.clients) {
          if (c.readyState !== 1) room.clients.delete(c);
        }
        if (room.clients.size >= 2) {
          ws.send(JSON.stringify({ type: 'error', message: 'Room pleine' }));
          return;
        }
        room.clients.add(ws);
        ws.roomCode = msg.code;
        ws.send(JSON.stringify({ type: 'paired', code: msg.code }));
        broadcast(room, ws, { type: 'partner_rejoined' });
        break;
      }

      case 'vibrate': {
        const room = rooms.get(ws.roomCode);
        if (room) broadcast(room, ws, { type: 'vibrate' });
        break;
      }

      case 'vibrate_start': {
        const room = rooms.get(ws.roomCode);
        if (room) broadcast(room, ws, { type: 'vibrate_start' });
        break;
      }

      case 'vibrate_stop': {
        const room = rooms.get(ws.roomCode);
        if (room) broadcast(room, ws, { type: 'vibrate_stop' });
        break;
      }

      case 'stop': {
        const room = rooms.get(ws.roomCode);
        if (room) broadcast(room, ws, { type: 'stop' });
        break;
      }
    }
  });

  ws.on('close', () => {
    if (ws.roomCode) {
      const room = rooms.get(ws.roomCode);
      if (room) {
        room.clients.delete(ws);
        broadcast(room, ws, { type: 'partner_left' });
        // Don't delete the room — partner can rejoin
        // Room will be cleaned up by the interval if expired
      }
    }
  });
});

// Heartbeat every 30s
setInterval(() => {
  wss.clients.forEach(ws => {
    if (!ws.isAlive) return ws.terminate();
    ws.isAlive = false;
    ws.ping();
  });
}, 30000);

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Vibra server running on http://localhost:${PORT}`);
});
