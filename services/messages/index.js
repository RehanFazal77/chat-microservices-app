
const express = require("express");
const cors = require("cors");
const morgan = require("morgan");
const mongoose = require("mongoose");
const jwt = require("jsonwebtoken");

const app = express();
app.use(cors());
app.use(express.json());
app.use(morgan("dev"));

const PORT = process.env.PORT || 4002;
const JWT_SECRET = process.env.JWT_SECRET || "devsecret";
const MONGO_URL = process.env.MONGO_URL || "mongodb://localhost:27017/chatapp";

mongoose.connect(MONGO_URL).then(() => console.log("Messages connected to Mongo")).catch(err => { console.error(err); process.exit(1); });

const messageSchema = new mongoose.Schema({
  roomId: { type: String, required: true },
  from: { type: String, required: true },
  content: { type: String, required: true },
  ts: { type: Date, default: Date.now }
}, { timestamps: true });

const Message = mongoose.model("Message", messageSchema);

function auth(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: "missing token" });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch (e) {
    return res.status(401).json({ error: "invalid token" });
  }
}

app.get("/health", (_, res) => res.json({ ok: true, service: "messages" }));

app.post("/messages", auth, async (req, res) => {
  const { roomId, content } = req.body;
  if (!roomId || !content) return res.status(400).json({ error: "roomId, content required" });
  const msg = await Message.create({ roomId, content, from: req.user.sub });
  res.status(201).json({ message: msg });
});

app.get("/messages/:roomId", auth, async (req, res) => {
  const { roomId } = req.params;
  const items = await Message.find({ roomId }).sort({ ts: 1 }).limit(200);
  res.json({ messages: items });
});

app.listen(PORT, () => console.log(`Messages service listening on ${PORT}`));
