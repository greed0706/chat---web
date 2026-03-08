import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';

const app = express();
const server = createServer(app);

const io = new Server(server, {
  cors: {
    origin: "http://localhost:5173",
    methods: ["GET", "POST"]
  }
});

app.use(cors());
app.use(express.json());

// Store connected users
const users = new Map();

io.on('connection', (socket) => {
  console.log(`User connected: ${socket.id}`);

  // User joins with a username
  socket.on('join', (username) => {
    users.set(socket.id, username);
    console.log(`${username} joined the chat`);
    
    // Notify all users
    io.emit('user_joined', {
      username,
      users: Array.from(users.values())
    });
  });

  // Handle incoming messages
  socket.on('send_message', (data) => {
    const username = users.get(socket.id) || 'Anonymous';
    const message = {
      id: Date.now(),
      username,
      text: data.text,
      timestamp: new Date().toISOString()
    };
    
    // Broadcast to all connected clients
    io.emit('new_message', message);
  });

  // Handle typing indicator
  socket.on('typing', (isTyping) => {
    const username = users.get(socket.id);
    if (username) {
      socket.broadcast.emit('user_typing', { username, isTyping });
    }
  });

  // Handle disconnection
  socket.on('disconnect', () => {
    const username = users.get(socket.id);
    users.delete(socket.id);
    console.log(`${username || 'User'} disconnected`);
    
    io.emit('user_left', {
      username,
      users: Array.from(users.values())
    });
  });
});

const PORT = 3000;
server.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});
