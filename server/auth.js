import { scryptSync, randomBytes, timingSafeEqual, createHash } from "node:crypto";

export function hashPassword(password) {
  // Cloudflare Workers 免费版 CPU 限额较低：在 Worker 中改用轻量加盐 SHA-256；
  // 本地 Node.js 完整版仍使用 scrypt。
  if (globalThis.__TEAMMATE_FAST_HASH__) {
    const salt = globalThis.__TEAMMATE_SEEDING__ ? "teammate-demo" : randomBytes(16).toString("hex");
    return `sha256:${salt}:${createHash("sha256").update(`${salt}:${password}`).digest("hex")}`;
  }
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password, stored) {
  if (typeof stored !== "string") return false;
  if (stored.startsWith("sha256:")) {
    const [, salt, hash] = stored.split(":");
    if (!salt || !hash) return false;
    return createHash("sha256").update(`${salt}:${password}`).digest("hex") === hash;
  }
  if (!stored.includes(":")) return false;
  const [salt, hash] = stored.split(":");
  const expected = Buffer.from(hash, "hex");
  const actual = scryptSync(password, salt, 64);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

export function sha256(value) {
  return createHash("sha256").update(value).digest("hex");
}

export function parseCookies(header = "") {
  const result = {};
  for (const part of header.split(";")) {
    const idx = part.indexOf("=");
    if (idx < 0) continue;
    const key = part.slice(0, idx).trim();
    const value = part.slice(idx + 1).trim();
    if (key) result[key] = decodeURIComponent(value);
  }
  return result;
}

export const SESSION_COOKIE = "teammate_session";
const SESSION_TTL = 7 * 24 * 60 * 60 * 1000;

export function createSession(db, userId, res, secure = false) {
  const token = randomBytes(32).toString("hex");
  const expiresAt = Date.now() + SESSION_TTL;
  db.prepare("DELETE FROM sessions WHERE expires_at < ?").run(Date.now());
  db.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)").run(
    sha256(token),
    userId,
    expiresAt,
  );
  const cookie = `${SESSION_COOKIE}=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${SESSION_TTL / 1000}${secure ? "; Secure" : ""}`;
  res.setHeader("Set-Cookie", cookie);
  return token;
}

export function clearSession(db, req, res) {
  const cookies = parseCookies(req.headers.cookie || "");
  const token = cookies[SESSION_COOKIE];
  if (token) {
    db.prepare("DELETE FROM sessions WHERE token_hash = ?").run(sha256(token));
  }
  res.setHeader("Set-Cookie", `${SESSION_COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0`);
}

export function getSessionUser(db, req) {
  const cookies = parseCookies(req.headers.cookie || "");
  const token = cookies[SESSION_COOKIE];
  if (!token) return null;
  const row = db
    .prepare(
      `SELECT u.*, s.expires_at AS session_expires_at
       FROM sessions s JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ?`,
    )
    .get(sha256(token));
  if (!row) return null;
  if (Number(row.session_expires_at) < Date.now()) {
    db.prepare("DELETE FROM sessions WHERE token_hash = ?").run(sha256(token));
    return null;
  }
  return row;
}
