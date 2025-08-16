
const express = require("express");
const cors = require("cors");
const morgan = require("morgan");
const mongoose = require("mongoose");
const jwt = require("jsonwebtoken");

const app = express();
app.use(cors());
app.use(express.json());
app.use(morgan("dev"));

const PORT = process.env.PORT || 4003;
const JWT_SECRET = process.env.JWT_SECRET || "devsecret";
const MONGO_URL = process.env.MONGO_URL || "mongodb://localhost:27017/chatapp";

mongoose.connect(MONGO_URL).then(() => console.log("Users connected to Mongo")).catch(err => { console.error(err); process.exit(1); });

const userSchema = new mongoose.Schema({
  email: { type: String, unique: true, required: true },
  name: { type: String, required: true },
  passwordHash: { type: String, required: true }
}, { timestamps: true });

const User = mongoose.model("User", userSchema);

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

app.get("/health", (_, res) => res.json({ ok: true, service: "users" }));

app.get("/me", auth, async (req, res) => {
  const user = await User.findById(req.user.sub).select("_id email name createdAt");
  if (!user) return res.status(404).json({ error: "user not found" });
  res.json({ user });
});

app.listen(PORT, () => console.log(`Users service listening on ${PORT}`));
