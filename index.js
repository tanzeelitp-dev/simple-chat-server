const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');

const app = express();
app.use(cors());
app.use(helmet());
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*' } // dev only — lock this down for production
});

// basic health route
app.get('/', (req, res) => res.send('Chat server running'));

// socket logic
io.on('connection', socket => {
  console.log('user connected', socket.id);

  // join room (single chat or channel)
  socket.on('join', ({ room, username }) => {
    socket.join(room);
    socket.data.username = username; // store on socket
    io.to(room).emit('system', { message: `${username} joined`, ts: Date.now() });
  });

  // typing indicator
  socket.on('typing', ({ room }) => {
    socket.to(room).emit('typing', { username: socket.data.username });
  });

  // send message
  socket.on('message', ({ room, text }) => {
    const msg = {
      id: Date.now() + '-' + Math.random().toString(36).slice(2,8),
      text,
      username: socket.data.username || 'Anonymous',
      ts: Date.now()
    };
    // persist here if using DB
    io.to(room).emit('message', msg);
  });

  socket.on('disconnect', (reason) => {
    console.log('user disconnected', socket.id, reason);
    // optionally broadcast disconnect to rooms the socket was in
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Server listening on ${PORT}`));