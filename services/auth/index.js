
const express = require("express");
const cors = require("cors");
const morgan = require("morgan");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const app = express();
app.use(cors());
app.use(express.json());
app.use(morgan("dev"));

const PORT = process.env.PORT || 4001;
const JWT_SECRET = process.env.JWT_SECRET || "devsecret";
const MONGO_URL = process.env.MONGO_URL || "mongodb://localhost:27017/chatapp";

mongoose.connect(MONGO_URL).then(() => {
  console.log("Auth connected to Mongo");
}).catch(err => {
  console.error("Mongo connection error:", err);
  process.exit(1);
});

const userSchema = new mongoose.Schema({
  email: { type: String, unique: true, required: true },
  name: { type: String, required: true },
  passwordHash: { type: String, required: true }
}, { timestamps: true });

const User = mongoose.model("User", userSchema);

app.get("/health", (_, res) => res.json({ ok: true, service: "auth" }));

app.post("/signup", async (req, res) => {
  try {
    const { email, name, password } = req.body;
    if (!email || !name || !password) return res.status(400).json({ error: "email, name, password required" });
    const existing = await User.findOne({ email });
    if (existing) return res.status(409).json({ error: "email already registered" });
    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({ email, name, passwordHash });
    const token = jwt.sign({ sub: user._id.toString(), email, name }, JWT_SECRET, { expiresIn: "7d" });
    res.json({ token, user: { _id: user._id, email, name } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "signup failed" });
  }
});

app.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: "email, password required" });
    const user = await User.findOne({ email });
    if (!user) return res.status(401).json({ error: "invalid credentials" });
    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) return res.status(401).json({ error: "invalid credentials" });
    const token = jwt.sign({ sub: user._id.toString(), email: user.email, name: user.name }, JWT_SECRET, { expiresIn: "7d" });
    res.json({ token, user: { _id: user._id, email: user.email, name: user.name } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "login failed" });
  }
});

app.listen(PORT, () => console.log(`Auth service listening on ${PORT}`));
