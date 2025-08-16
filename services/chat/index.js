
const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const cors = require("cors");
const morgan = require("morgan");
const jwt = require("jsonwebtoken");
const axios = require("axios");
const { createAdapter } = require("@socket.io/redis-adapter");
const { createClient } = require("redis");

const app = express();
app.use(cors());
app.use(express.json());
app.use(morgan("dev"));

const server = http.createServer(app);

const PORT = process.env.PORT || 4004;
const JWT_SECRET = process.env.JWT_SECRET || "devsecret";
const MESSAGES_URL = process.env.MESSAGES_URL || "http://messages:4002";
console.log("REDIS_URL from env:", process.env.REDIS_URL);
const REDIS_URL = process.env.REDIS_URL || null;

const io = new Server(server, {
  cors: { origin: "*", methods: ["GET", "POST"] },
  path: "/socket.io"
});

(async () => {
  if (REDIS_URL) {
    const pubClient = createClient({ url: REDIS_URL });
    const subClient = pubClient.duplicate();
    await pubClient.connect();
    await subClient.connect();
    io.adapter(createAdapter(pubClient, subClient));
    console.log("Chat using Redis adapter");
  } else {
    console.log("Chat running without Redis adapter");
  }
})();

io.use((socket, next) => {
  try {
    const token = socket.handshake.auth?.token || socket.handshake.query?.token;
    if (!token) return next(new Error("missing token"));
    const user = jwt.verify(token, JWT_SECRET);
    socket.user = user;
    next();
  } catch (e) {
    next(new Error("invalid token"));
  }
});

io.on("connection", (socket) => {
  console.log("A user connected:", socket.id);
  socket.on("join", (roomId) => {
    console.log("User", socket.id, "joined room", roomId);
    if (typeof roomId !== "string") return;
    socket.join(roomId);
  });

  socket.on("chat:send", async (payload, cb) => {
    console.log("Message from", socket.id, "in room", payload.roomId, ":", payload.content);
    try {
      const { roomId, content } = payload || {};
      if (!roomId || !content) return cb && cb({ ok: false, error: "roomId, content required" });
      io.to(roomId).emit("chat:new", {
        roomId,
        content,
        from: { id: socket.user.sub, name: socket.user.name, email: socket.user.email },
        ts: Date.now()
      });
      await axios.post(`${MESSAGES_URL}/messages`, { roomId, content, from: socket.user.sub }, {
        headers: { Authorization: `Bearer ${socket.handshake.auth?.token || socket.handshake.query?.token}` }
      });
      cb && cb({ ok: true });
    } catch (err) {
      cb && cb({ ok: false, error: "failed to send" });
    }
  });
});

app.get("/health", (_, res) => res.json({ ok: true, service: "chat" }));

server.listen(PORT, () => console.log(`Chat service listening on ${PORT}`));
