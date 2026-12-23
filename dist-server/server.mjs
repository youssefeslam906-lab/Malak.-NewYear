// server.ts
import express from "express";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";
import dotenv from "dotenv";
dotenv.config();
var __filename = fileURLToPath(import.meta.url);
var __dirname = path.dirname(__filename);
var isBundledServer = path.basename(__dirname) === "dist-server";
var isProduction = process.env.NODE_ENV === "production" || isBundledServer;
var ROOT_DIR = isBundledServer ? path.resolve(__dirname, "..") : __dirname;
var DATA_DIR = path.resolve(ROOT_DIR, "data");
var UPLOADS_DIR = path.resolve(DATA_DIR, "uploads");
var DB_PATH = path.resolve(DATA_DIR, "malak.sqlite");
fs.mkdirSync(UPLOADS_DIR, { recursive: true });
var db = new DatabaseSync(DB_PATH);
db.exec("PRAGMA journal_mode = WAL;");
db.exec("PRAGMA foreign_keys = ON;");
db.exec(`
  CREATE TABLE IF NOT EXISTS auth_config (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    password_hash TEXT NOT NULL,
    password_salt TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    created_at INTEGER NOT NULL,
    expires_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS site_settings (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    recipient_name TEXT NOT NULL,
    year_label TEXT NOT NULL,
    countdown_target TEXT NOT NULL,
    countdown_note TEXT NOT NULL,
    letter_salutation TEXT NOT NULL,
    letter_body TEXT NOT NULL,
    letter_closing TEXT NOT NULL,
    question_title TEXT NOT NULL,
    question_answer TEXT,
    question_answered_at TEXT,
    audio_url TEXT,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS memories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    image_url TEXT NOT NULL,
    caption TEXT NOT NULL DEFAULT '',
    memory_date TEXT NOT NULL DEFAULT '',
    sort_order INTEGER NOT NULL DEFAULT 0,
    image_scale REAL NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    mood TEXT NOT NULL DEFAULT '',
    body TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
`);
function nowIso() {
  return (/* @__PURE__ */ new Date()).toISOString();
}
var existingSettings = db.prepare("SELECT id FROM site_settings WHERE id = 1").get();
if (!existingSettings) {
  db.prepare(`
    INSERT INTO site_settings (
      id, recipient_name, year_label, countdown_target, countdown_note,
      letter_salutation, letter_body, letter_closing, question_title,
      question_answer, question_answered_at, audio_url, updated_at
    ) VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, NULL, NULL, '', ?)
  `).run(
    "\u0645\u0644\u0643",
    "2027",
    "2027-01-01T00:00:00",
    "\u0627\u0644\u0645\u0648\u0639\u062F \u0627\u0644\u0645\u0646\u062A\u0638\u0631: \u0644\u064A\u0644\u0629 31 \u062F\u064A\u0633\u0645\u0628\u0631 \u0627\u0644\u0633\u0627\u0639\u0629 12",
    "\u0645\u0644\u0643\u060C",
    "\u0627\u0644\u0633\u0646\u0629 \u062F\u064A \u062C\u0631\u064A\u062A \u0628\u0633\u0631\u0639\u0629\u060C \u0628\u0633 \u0645\u0646 \u0623\u062C\u0645\u0644 \u0645\u0627 \u0641\u064A\u0647\u0627 \u0625\u0646\u0643 \u0643\u0646\u062A\u064A \u0641\u064A\u0647\u0627.\n\u0634\u0643\u0631\u0627\u064B \u0639\u0644\u0649 \u0643\u0644 \u0636\u062D\u0643\u0629 \u0648\u0643\u0644 \u0644\u062D\u0638\u0629\u060C \u0648\u0639\u0644\u0649 \u0643\u0644 \u0645\u0631\u0629 \u0642\u0627\u0628\u0644\u062A\u064A \u064A\u0648\u0645\u064A \u0641\u064A\u0647\u0627 \u0648\u062E\u0644\u0651\u064A\u062A\u064A\u0647 \u0623\u062D\u0644\u0649.\n\u0627\u0644\u0633\u0646\u0629 \u0627\u0644\u062C\u0627\u064A\u0629 \u0639\u0646\u062F\u064A \u0644\u064A\u0643\u064A \u062E\u0637\u0637 \u0643\u062A\u064A\u0631\u060C \u0648\u0648\u0627\u062B\u0642 \u0625\u0646 \u0643\u0644 \u0648\u0627\u062D\u062F\u0629 \u0645\u0646\u0647\u0645 \u062C\u0646\u0628\u0643 \u0647\u062A\u0643\u0648\u0646 \u0623\u062C\u0645\u0644 \u0628\u0643\u062A\u064A\u0631.",
    "\u062D\u0628\u064A\u0628\u0643",
    "\u0646\u0643\u0645\u0651\u0644 2027 \u0633\u0648\u0627\u061F",
    nowIso()
  );
}
var memoryCount = db.prepare("SELECT COUNT(*) AS count FROM memories").get();
if (memoryCount.count === 0) {
  const insertMemory = db.prepare(`
    INSERT INTO memories (image_url, caption, memory_date, sort_order, image_scale, created_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  const created = nowIso();
  insertMemory.run(
    "/src/assets/images/memory_lantern_sky_1798042732225.jpg",
    "\u0623\u0648\u0644 \u0623\u0645\u0646\u064A\u0629 \u0644\u0644\u0633\u0646\u0629 \u0627\u0644\u062C\u062F\u064A\u062F\u0629 \u0645\u0639 \u0627\u0644\u0633\u0645\u0627 \u0648\u0627\u0644\u0646\u062C\u0648\u0645",
    "\u0644\u064A\u0644\u0629 \u0635\u064A\u0641",
    1,
    1,
    created
  );
  insertMemory.run(
    "/src/assets/images/memory_flowers_car_1798042732362.jpg",
    "\u0627\u0644\u0648\u0631\u062F \u0627\u0644\u0644\u064A \u0643\u0627\u0646 \u064A\u0633\u062A\u0627\u0647\u0644 \u0636\u062D\u0643\u062A\u0643 \u0627\u0644\u062D\u0644\u0648\u0629",
    "\u0623\u062D\u0644\u0649 \u0645\u0641\u0627\u062C\u0623\u0629",
    2,
    1,
    created
  );
  insertMemory.run(
    "/src/assets/images/memory_beach_walk_1798042732061.jpg",
    "\u062A\u0645\u0634\u064A\u0629 \u0647\u0627\u062F\u064A\u0629 \u0639\u0644\u0649 \u0627\u0644\u0628\u062D\u0631 \u0648\u0627\u0644\u062F\u0646\u064A\u0627 \u0643\u0644\u0647\u0627 \u0633\u0627\u0643\u062A\u0629",
    "\u0648\u0642\u062A \u0627\u0644\u063A\u0631\u0648\u0628",
    3,
    1.08,
    created
  );
  insertMemory.run(
    "/src/assets/images/memory_sparklers_night_1798042730003.jpg",
    "\u0636\u062D\u0643\u062A\u0643 \u0648\u0642\u062A \u0627\u0644\u0627\u062D\u062A\u0641\u0627\u0644 \u0648\u0623\u062D\u0644\u0649 \u0630\u0643\u0631\u0649 \u0641\u064A \u0627\u0644\u0633\u0646\u0629",
    "\u0644\u064A\u0644\u0629 \u0627\u0644\u0633\u0646\u0629 \u0627\u0644\u062C\u062F\u064A\u062F\u0629",
    4,
    1.28,
    created
  );
}
var SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1e3;
var LOGIN_WINDOW_MS = 5 * 60 * 1e3;
var MAX_LOGIN_ATTEMPTS = 12;
var loginAttempts = /* @__PURE__ */ new Map();
function hashToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}
function hashPassword(password, salt) {
  const actualSalt = salt || crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, actualSalt, 64).toString("hex");
  return { hash: derived, salt: actualSalt };
}
function safeEqualHex(a, b) {
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(Buffer.from(a, "hex"), Buffer.from(b, "hex"));
}
function getEnvPassword() {
  return (process.env.APP_PASSWORD || "").trim();
}
function getStoredAuth() {
  return db.prepare("SELECT password_hash, password_salt FROM auth_config WHERE id = 1").get();
}
function isPasswordConfigured() {
  if (getEnvPassword().length > 0) return true;
  return Boolean(getStoredAuth());
}
function verifyPassword(input) {
  const envPass = getEnvPassword();
  if (envPass.length > 0) {
    const envHash = crypto.createHash("sha256").update(envPass).digest();
    const inputHash = crypto.createHash("sha256").update(input).digest();
    return crypto.timingSafeEqual(envHash, inputHash);
  }
  const stored = getStoredAuth();
  if (!stored) return false;
  const derived = crypto.scryptSync(input, stored.password_salt, 64).toString("hex");
  return safeEqualHex(derived, stored.password_hash);
}
function createSession() {
  const now = Date.now();
  db.prepare("DELETE FROM sessions WHERE expires_at < ?").run(now);
  const rawToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = hashToken(rawToken);
  db.prepare("INSERT INTO sessions (token_hash, created_at, expires_at) VALUES (?, ?, ?)").run(
    tokenHash,
    now,
    now + SESSION_TTL_MS
  );
  return rawToken;
}
function extractBearerToken(req) {
  const header = req.headers.authorization;
  if (!header || typeof header !== "string" || !header.startsWith("Bearer ")) {
    return null;
  }
  const token = header.slice(7).trim();
  return token.length > 0 && token.length <= 200 ? token : null;
}
function isAuthenticated(req) {
  const token = extractBearerToken(req);
  if (!token) return false;
  const tokenHash = hashToken(token);
  const row = db.prepare("SELECT expires_at FROM sessions WHERE token_hash = ?").get(tokenHash);
  if (!row) return false;
  if (row.expires_at < Date.now()) {
    db.prepare("DELETE FROM sessions WHERE token_hash = ?").run(tokenHash);
    return false;
  }
  return true;
}
function requireAuth(req, res, next) {
  if (!isAuthenticated(req)) {
    res.status(401).json({ error: "\u064A\u0631\u062C\u0649 \u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u062E\u0648\u0644 \u0628\u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631 \u0623\u0648\u0644\u0627\u064B" });
    return;
  }
  next();
}
function isSafeImageUrl(url) {
  const trimmed = url.trim();
  if (!trimmed || trimmed.length > 1e3) return false;
  if (trimmed.startsWith("/src/assets/images/") || trimmed.startsWith("/api/uploads/")) {
    return !trimmed.includes("..");
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}
function isSafeAudioUrl(url) {
  const trimmed = url.trim();
  if (!trimmed) return true;
  if (trimmed.length > 1e3) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}
function clampString(value, maxLen) {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, maxLen);
}
function checkRateLimit(ip) {
  const now = Date.now();
  const entry = loginAttempts.get(ip);
  if (!entry || now > entry.resetAt) {
    loginAttempts.set(ip, { count: 1, resetAt: now + LOGIN_WINDOW_MS });
    return true;
  }
  if (entry.count >= MAX_LOGIN_ATTEMPTS) {
    return false;
  }
  entry.count += 1;
  return true;
}
var IMAGE_MIME_MAP = {
  "image/jpeg": {
    ext: "jpg",
    magic: (b) => b.length >= 3 && b[0] === 255 && b[1] === 216 && b[2] === 255
  },
  "image/png": {
    ext: "png",
    magic: (b) => b.length >= 8 && b[0] === 137 && b[1] === 80 && b[2] === 78 && b[3] === 71
  },
  "image/webp": {
    ext: "webp",
    magic: (b) => b.length >= 12 && b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP"
  },
  "image/gif": {
    ext: "gif",
    magic: (b) => b.length >= 6 && (b.toString("ascii", 0, 6) === "GIF87a" || b.toString("ascii", 0, 6) === "GIF89a")
  }
};
function getFullContent() {
  const settings = db.prepare("SELECT * FROM site_settings WHERE id = 1").get();
  const memories = db.prepare("SELECT * FROM memories ORDER BY sort_order ASC, id ASC").all();
  const messages = db.prepare("SELECT * FROM messages ORDER BY id DESC LIMIT 100").all();
  return {
    settings: {
      recipientName: String(settings.recipient_name || "\u0645\u0644\u0643"),
      yearLabel: String(settings.year_label || "2027"),
      countdownTarget: String(settings.countdown_target || "2027-01-01T00:00:00"),
      countdownNote: String(settings.countdown_note || "\u0627\u0644\u0645\u0648\u0639\u062F \u0627\u0644\u0645\u0646\u062A\u0638\u0631: \u0644\u064A\u0644\u0629 31 \u062F\u064A\u0633\u0645\u0628\u0631 \u0627\u0644\u0633\u0627\u0639\u0629 12"),
      letterSalutation: String(settings.letter_salutation || "\u0645\u0644\u0643\u060C"),
      letterBody: String(settings.letter_body || ""),
      letterClosing: String(settings.letter_closing || "\u062D\u0628\u064A\u0628\u0643"),
      questionTitle: String(settings.question_title || "\u0646\u0643\u0645\u0651\u0644 2027 \u0633\u0648\u0627\u061F"),
      questionAnswer: settings.question_answer ? String(settings.question_answer) : null,
      questionAnsweredAt: settings.question_answered_at ? String(settings.question_answered_at) : null,
      audioUrl: String(settings.audio_url || ""),
      updatedAt: String(settings.updated_at || "")
    },
    memories: memories.map((m) => ({
      id: Number(m.id),
      imageUrl: String(m.image_url),
      caption: String(m.caption || ""),
      memoryDate: String(m.memory_date || ""),
      sortOrder: Number(m.sort_order || 0),
      imageScale: Number(m.image_scale || 1),
      createdAt: String(m.created_at || "")
    })),
    messages: messages.map((msg) => ({
      id: Number(msg.id),
      mood: String(msg.mood || ""),
      body: String(msg.body || ""),
      createdAt: String(msg.created_at || "")
    }))
  };
}
async function startServer() {
  const app = express();
  app.set("trust proxy", 1);
  app.use((_req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    next();
  });
  app.use("/api/memories/upload", express.json({ limit: "12mb" }));
  app.use(express.json({ limit: "1mb" }));
  app.get("/api/uploads/:filename", (req, res) => {
    const filename = req.params.filename;
    if (!/^[a-f0-9-]+\.(jpg|png|webp|gif)$/i.test(filename)) {
      res.status(400).json({ error: "Invalid filename" });
      return;
    }
    const resolved = path.resolve(UPLOADS_DIR, filename);
    if (!resolved.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(resolved)) {
      res.status(404).json({ error: "Image not found" });
      return;
    }
    res.setHeader("Cache-Control", "public, max-age=604800, immutable");
    res.sendFile(resolved);
  });
  app.get("/api/auth/status", (req, res) => {
    const settings = db.prepare("SELECT recipient_name, year_label FROM site_settings WHERE id = 1").get();
    res.json({
      configured: isPasswordConfigured(),
      envManaged: getEnvPassword().length > 0,
      authenticated: isAuthenticated(req),
      recipientName: settings?.recipient_name || "\u0645\u0644\u0643",
      yearLabel: settings?.year_label || "2027"
    });
  });
  app.post("/api/auth/setup", (req, res) => {
    if (isPasswordConfigured()) {
      res.status(409).json({ error: "\u062A\u0645 \u0625\u0639\u062F\u0627\u062F \u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631 \u0628\u0627\u0644\u0641\u0639\u0644" });
      return;
    }
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    const confirmPassword = typeof req.body?.confirmPassword === "string" ? req.body.confirmPassword : "";
    if (password.trim().length < 4 || password.length > 128) {
      res.status(400).json({ error: "\u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631 \u0644\u0627\u0632\u0645 \u062A\u0643\u0648\u0646 4 \u062D\u0631\u0648\u0641 \u0623\u0648 \u0623\u0631\u0642\u0627\u0645 \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644" });
      return;
    }
    if (password !== confirmPassword) {
      res.status(400).json({ error: "\u0643\u0644\u0645\u062A\u0627 \u0627\u0644\u0645\u0631\u0648\u0631 \u063A\u064A\u0631 \u0645\u062A\u0637\u0627\u0628\u0642\u062A\u064A\u0646" });
      return;
    }
    const { hash, salt } = hashPassword(password);
    db.prepare(`
      INSERT OR IGNORE INTO auth_config (id, password_hash, password_salt, updated_at)
      VALUES (1, ?, ?, ?)
    `).run(hash, salt, nowIso());
    const token = createSession();
    res.status(201).json({ token, configured: true });
  });
  app.post("/api/auth/login", (req, res) => {
    const clientIp = req.ip || req.socket.remoteAddress || "unknown";
    if (!checkRateLimit(clientIp)) {
      res.status(429).json({ error: "\u0645\u062D\u0627\u0648\u0644\u0627\u062A \u0643\u062A\u064A\u0631\u060C \u0627\u0633\u062A\u0646\u064A \u062F\u0642\u0627\u064A\u0642 \u0648\u062C\u0631\u0628\u064A \u062A\u0627\u0646\u064A" });
      return;
    }
    if (!isPasswordConfigured()) {
      res.status(400).json({ error: "\u0644\u0633\u0647 \u0645\u0627 \u0627\u062A\u0639\u0645\u0644\u0634 \u0643\u0644\u0645\u0629 \u0645\u0631\u0648\u0631 \u0644\u0644\u0646\u0638\u0627\u0645" });
      return;
    }
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    if (!password || password.length > 128) {
      res.status(400).json({ error: "\u0627\u0643\u062A\u0628\u064A \u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631" });
      return;
    }
    if (!verifyPassword(password)) {
      res.status(401).json({ error: "\u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631 \u063A\u064A\u0631 \u0635\u062D\u064A\u062D\u0629\u060C \u062C\u0631\u0628\u064A \u062A\u0627\u0646\u064A" });
      return;
    }
    loginAttempts.delete(clientIp);
    const token = createSession();
    res.json({ token });
  });
  app.post("/api/auth/logout", (req, res) => {
    const token = extractBearerToken(req);
    if (token) {
      db.prepare("DELETE FROM sessions WHERE token_hash = ?").run(hashToken(token));
    }
    res.json({ ok: true });
  });
  app.post("/api/auth/change-password", requireAuth, (req, res) => {
    if (getEnvPassword().length > 0) {
      res.status(400).json({
        error: "\u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631 \u0645\u062A\u062D\u062F\u0629 \u062D\u0627\u0644\u064A\u0627\u064B \u0645\u0646 \u0625\u0639\u062F\u0627\u062F\u0627\u062A \u0627\u0644\u0633\u064A\u0631\u0641\u0631 (APP_PASSWORD) \u0648\u064A\u062C\u0628 \u062A\u063A\u064A\u064A\u0631\u0647\u0627 \u0645\u0646 \u0647\u0646\u0627\u0643"
      });
      return;
    }
    const currentPassword = typeof req.body?.currentPassword === "string" ? req.body.currentPassword : "";
    const newPassword = typeof req.body?.newPassword === "string" ? req.body.newPassword : "";
    if (!verifyPassword(currentPassword)) {
      res.status(401).json({ error: "\u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631 \u0627\u0644\u062D\u0627\u0644\u064A\u0629 \u063A\u064A\u0631 \u0635\u062D\u064A\u062D\u0629" });
      return;
    }
    if (newPassword.trim().length < 4 || newPassword.length > 128) {
      res.status(400).json({ error: "\u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631 \u0627\u0644\u062C\u062F\u064A\u062F\u0629 \u0644\u0627\u0632\u0645 \u062A\u0643\u0648\u0646 4 \u062D\u0631\u0648\u0641 \u0623\u0648 \u0623\u0631\u0642\u0627\u0645 \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644" });
      return;
    }
    const { hash, salt } = hashPassword(newPassword);
    db.prepare(`
      UPDATE auth_config SET password_hash = ?, password_salt = ?, updated_at = ? WHERE id = 1
    `).run(hash, salt, nowIso());
    const activeToken = extractBearerToken(req);
    if (activeToken) {
      db.prepare("DELETE FROM sessions WHERE token_hash != ?").run(hashToken(activeToken));
    }
    res.json({ ok: true });
  });
  app.get("/api/public/content", (_req, res) => {
    const full = getFullContent();
    res.json({
      settings: full.settings,
      memories: full.memories,
      messagesCount: full.messages.length
    });
  });
  app.post("/api/public/answer", (req, res) => {
    const answer = req.body?.answer === "yes" ? "yes" : null;
    if (!answer) {
      res.status(400).json({ error: "\u0642\u064A\u0645\u0629 \u0627\u0644\u0625\u062C\u0627\u0628\u0629 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D\u0629" });
      return;
    }
    const answeredAt = nowIso();
    db.prepare(`
      UPDATE site_settings SET question_answer = ?, question_answered_at = ?, updated_at = ? WHERE id = 1
    `).run(answer, answeredAt, nowIso());
    res.json({ questionAnswer: answer, questionAnsweredAt: answeredAt });
  });
  const messageAttempts = /* @__PURE__ */ new Map();
  app.post("/api/public/messages", (req, res) => {
    const clientIp = req.ip || req.socket.remoteAddress || "unknown";
    const now = Date.now();
    const entry = messageAttempts.get(clientIp);
    if (!entry || now > entry.resetAt) {
      messageAttempts.set(clientIp, { count: 1, resetAt: now + 60 * 1e3 });
    } else if (entry.count >= 15) {
      res.status(429).json({ error: "\u0627\u0633\u062A\u0646\u064A \u0644\u062D\u0638\u0629 \u0648\u062C\u0631\u0628\u064A \u062A\u0628\u0639\u062A\u064A \u0627\u0644\u0631\u0633\u0627\u0644\u0629 \u062A\u0627\u0646\u064A" });
      return;
    } else {
      entry.count += 1;
    }
    const mood = clampString(req.body?.mood, 60);
    const body = clampString(req.body?.body, 2e3);
    if (!body) {
      res.status(400).json({ error: "\u0627\u0643\u062A\u0628\u064A \u0631\u0633\u0627\u0644\u0629 \u0627\u0644\u0623\u0648\u0644 \u0642\u0628\u0644 \u0645\u0627 \u062A\u0628\u0639\u062A\u064A" });
      return;
    }
    const createdAt = nowIso();
    db.prepare("INSERT INTO messages (mood, body, created_at) VALUES (?, ?, ?)").run(
      mood,
      body,
      createdAt
    );
    const countRow = db.prepare("SELECT COUNT(*) AS count FROM messages").get();
    res.status(201).json({
      ok: true,
      messagesCount: Number(countRow.count)
    });
  });
  app.get("/api/content", requireAuth, (_req, res) => {
    res.json(getFullContent());
  });
  app.put("/api/settings", requireAuth, (req, res) => {
    const recipientName = clampString(req.body?.recipientName, 60) || "\u0645\u0644\u0643";
    const yearLabel = clampString(req.body?.yearLabel, 12) || "2027";
    const countdownTargetRaw = clampString(req.body?.countdownTarget, 40) || "2027-01-01T00:00:00";
    const parsedTarget = Date.parse(countdownTargetRaw);
    if (Number.isNaN(parsedTarget)) {
      res.status(400).json({ error: "\u062A\u0627\u0631\u064A\u062E \u0627\u0644\u0639\u062F \u0627\u0644\u062A\u0646\u0627\u0632\u0644\u064A \u063A\u064A\u0631 \u0635\u062D\u064A\u062D" });
      return;
    }
    const countdownNote = clampString(req.body?.countdownNote, 160);
    const letterSalutation = clampString(req.body?.letterSalutation, 80) || `${recipientName}\u060C`;
    const letterBody = clampString(req.body?.letterBody, 4e3);
    const letterClosing = clampString(req.body?.letterClosing, 80) || "\u062D\u0628\u064A\u0628\u0643";
    const questionTitle = clampString(req.body?.questionTitle, 120) || "\u0646\u0643\u0645\u0651\u0644 2027 \u0633\u0648\u0627\u061F";
    const audioUrl = clampString(req.body?.audioUrl, 1e3);
    if (!isSafeAudioUrl(audioUrl)) {
      res.status(400).json({ error: "\u0631\u0627\u0628\u0637 \u0627\u0644\u0623\u063A\u0646\u064A\u0629 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D" });
      return;
    }
    db.prepare(`
      UPDATE site_settings
      SET recipient_name = ?, year_label = ?, countdown_target = ?, countdown_note = ?,
          letter_salutation = ?, letter_body = ?, letter_closing = ?, question_title = ?,
          audio_url = ?, updated_at = ?
      WHERE id = 1
    `).run(
      recipientName,
      yearLabel,
      countdownTargetRaw,
      countdownNote,
      letterSalutation,
      letterBody,
      letterClosing,
      questionTitle,
      audioUrl,
      nowIso()
    );
    res.json(getFullContent().settings);
  });
  app.post("/api/answer", requireAuth, (req, res) => {
    const answer = req.body?.answer === "yes" ? "yes" : req.body?.answer === "reset" ? null : null;
    const answeredAt = answer ? nowIso() : null;
    db.prepare(`
      UPDATE site_settings SET question_answer = ?, question_answered_at = ?, updated_at = ? WHERE id = 1
    `).run(answer, answeredAt, nowIso());
    res.json({ questionAnswer: answer, questionAnsweredAt: answeredAt });
  });
  app.delete("/api/messages/:id", requireAuth, (req, res) => {
    const id = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: "\u0645\u0639\u0631\u0641 \u0627\u0644\u0631\u0633\u0627\u0644\u0629 \u063A\u064A\u0631 \u0635\u062D\u064A\u062D" });
      return;
    }
    db.prepare("DELETE FROM messages WHERE id = ?").run(id);
    res.json({ ok: true });
  });
  app.post("/api/memories", requireAuth, (req, res) => {
    const imageUrl = clampString(req.body?.imageUrl, 1e3);
    const caption = clampString(req.body?.caption, 200);
    const memoryDate = clampString(req.body?.memoryDate, 80);
    const scaleRaw = Number(req.body?.imageScale);
    const imageScale = Number.isFinite(scaleRaw) ? Math.min(2, Math.max(1, scaleRaw)) : 1;
    if (!isSafeImageUrl(imageUrl)) {
      res.status(400).json({ error: "\u0631\u0627\u0628\u0637 \u0627\u0644\u0635\u0648\u0631\u0629 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D" });
      return;
    }
    const maxOrder = db.prepare("SELECT COALESCE(MAX(sort_order), 0) AS m FROM memories").get();
    const createdAt = nowIso();
    const result = db.prepare(
      "INSERT INTO memories (image_url, caption, memory_date, sort_order, image_scale, created_at) VALUES (?, ?, ?, ?, ?, ?)"
    ).run(imageUrl, caption, memoryDate, Number(maxOrder.m) + 1, imageScale, createdAt);
    res.status(201).json({
      id: Number(result.lastInsertRowid),
      imageUrl,
      caption,
      memoryDate,
      sortOrder: Number(maxOrder.m) + 1,
      imageScale,
      createdAt
    });
  });
  app.post("/api/memories/upload", requireAuth, (req, res) => {
    const dataUrl = typeof req.body?.dataUrl === "string" ? req.body.dataUrl : "";
    const caption = clampString(req.body?.caption, 200);
    const memoryDate = clampString(req.body?.memoryDate, 80);
    const match = /^data:(image\/(?:jpeg|png|webp|gif));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
    if (!match) {
      res.status(400).json({ error: "\u0635\u064A\u063A\u0629 \u0627\u0644\u0635\u0648\u0631\u0629 \u063A\u064A\u0631 \u0645\u062F\u0639\u0648\u0645\u0629 (JPG / PNG / WebP / GIF \u0641\u0642\u0637)" });
      return;
    }
    const mime = match[1];
    const spec = IMAGE_MIME_MAP[mime];
    if (!spec) {
      res.status(400).json({ error: "\u0635\u064A\u063A\u0629 \u0627\u0644\u0635\u0648\u0631\u0629 \u063A\u064A\u0631 \u0645\u062F\u0639\u0648\u0645\u0629" });
      return;
    }
    const buffer = Buffer.from(match[2], "base64");
    if (buffer.length === 0 || buffer.length > 8 * 1024 * 1024) {
      res.status(400).json({ error: "\u062D\u062C\u0645 \u0627\u0644\u0635\u0648\u0631\u0629 \u064A\u062C\u0628 \u0623\u0646 \u064A\u0643\u0648\u0646 \u0623\u0642\u0644 \u0645\u0646 8 \u0645\u064A\u062C\u0627" });
      return;
    }
    if (!spec.magic(buffer)) {
      res.status(400).json({ error: "\u0645\u0644\u0641 \u0627\u0644\u0635\u0648\u0631\u0629 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D" });
      return;
    }
    const filename = `${crypto.randomUUID()}.${spec.ext}`;
    const targetPath = path.resolve(UPLOADS_DIR, filename);
    if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(400).json({ error: "\u0645\u0633\u0627\u0631 \u0627\u0644\u0645\u0644\u0641 \u063A\u064A\u0631 \u0622\u0645\u0646" });
      return;
    }
    fs.writeFileSync(targetPath, buffer);
    const maxOrder = db.prepare("SELECT COALESCE(MAX(sort_order), 0) AS m FROM memories").get();
    const createdAt = nowIso();
    const imageUrl = `/api/uploads/${filename}`;
    const result = db.prepare(
      "INSERT INTO memories (image_url, caption, memory_date, sort_order, image_scale, created_at) VALUES (?, ?, ?, ?, 1, ?)"
    ).run(imageUrl, caption, memoryDate, Number(maxOrder.m) + 1, createdAt);
    res.status(201).json({
      id: Number(result.lastInsertRowid),
      imageUrl,
      caption,
      memoryDate,
      sortOrder: Number(maxOrder.m) + 1,
      imageScale: 1,
      createdAt
    });
  });
  app.delete("/api/memories/:id", requireAuth, (req, res) => {
    const id = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: "\u0645\u0639\u0631\u0641 \u0627\u0644\u0635\u0648\u0631\u0629 \u063A\u064A\u0631 \u0635\u062D\u064A\u062D" });
      return;
    }
    const row = db.prepare("SELECT image_url FROM memories WHERE id = ?").get(id);
    if (row && row.image_url.startsWith("/api/uploads/")) {
      const filename = path.basename(row.image_url);
      if (/^[a-f0-9-]+\.(jpg|png|webp|gif)$/i.test(filename)) {
        const target = path.resolve(UPLOADS_DIR, filename);
        if (target.startsWith(UPLOADS_DIR + path.sep) && fs.existsSync(target)) {
          fs.unlinkSync(target);
        }
      }
    }
    db.prepare("DELETE FROM memories WHERE id = ?").run(id);
    res.json({ ok: true });
  });
  app.all("/api/*", (_req, res) => {
    res.status(404).json({ error: "\u0627\u0644\u0645\u0633\u0627\u0631 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F" });
  });
  app.use((err, _req, res, _next) => {
    const statusErr = err;
    if (statusErr?.type === "entity.too.large" || statusErr?.status === 413) {
      res.status(413).json({ error: "\u062D\u062C\u0645 \u0627\u0644\u0645\u0644\u0641 \u0643\u0628\u064A\u0631 \u062C\u062F\u0627\u064B\u060C \u0627\u062E\u062A\u0627\u0631\u064A \u0635\u0648\u0631\u0629 \u0623\u0635\u063A\u0631" });
      return;
    }
    if (err instanceof SyntaxError && statusErr?.status === 400) {
      res.status(400).json({ error: "\u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0637\u0644\u0628 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D\u0629" });
      return;
    }
    res.status(500).json({ error: "\u062D\u0635\u0644 \u062E\u0637\u0623 \u0641\u064A \u0627\u0644\u0633\u064A\u0631\u0641\u0631\u060C \u062C\u0631\u0628\u064A \u062A\u0627\u0646\u064A" });
  });
  if (!isProduction) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(ROOT_DIR, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }
  const port = Number(process.env.PORT) || 3e3;
  app.listen(port, "0.0.0.0", () => {
    console.log(`Malak Love Story server running on http://0.0.0.0:${port}`);
  });
}
startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
