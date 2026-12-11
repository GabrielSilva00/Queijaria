import "server-only";
import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { database } from "./db";
import { verifyPassword } from "./password";
import { hashToken } from "./store";

const cookieName = "dalbello_admin";
type Admin = { id: string; email: string; demo: boolean };
const lifetime = 60 * 60 * 8;

export async function signIn(email: string, password: string) {
  const { rows } = await database().query<Admin & { password_hash: string }>(
    "SELECT id, email, demo, password_hash FROM admins WHERE email = $1", [email],
  );
  const admin = rows[0];
  if (!(await verifyPassword(password, admin?.password_hash)) || (admin?.demo && process.env.ENABLE_DEMO_ADMIN !== "1")) return false;
  const db = database();
  const jar = await cookies();
  const prior = jar.get(cookieName)?.value;
  if (prior) await db.query("DELETE FROM sessions WHERE token_hash = $1", [hashToken(prior)]);
  await db.query("DELETE FROM sessions WHERE expires_at <= now()");
  const token = randomBytes(32).toString("base64url");
  await db.query("INSERT INTO sessions (token_hash, admin_id, expires_at) VALUES ($1,$2,$3)",
    [hashToken(token), admin.id, new Date(Date.now() + lifetime * 1000)]);
  jar.set(cookieName, token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: lifetime });
  return true;
}

export async function currentAdmin() {
  const token = (await cookies()).get(cookieName)?.value;
  if (!token || !/^[A-Za-z0-9_-]{43}$/.test(token)) return null;
  const { rows } = await database().query<Admin>(`SELECT a.id, a.email, a.demo FROM sessions s
    JOIN admins a ON s.admin_id = a.id WHERE s.token_hash = $1 AND s.expires_at > now()`, [hashToken(token)]);
  const admin = rows[0];
  return admin && (!admin.demo || process.env.ENABLE_DEMO_ADMIN === "1") ? admin : null;
}

export async function signOut() {
  const jar = await cookies();
  const token = jar.get(cookieName)?.value;
  if (token) await database().query("DELETE FROM sessions WHERE token_hash = $1", [hashToken(token)]);
  jar.delete(cookieName);
}

export async function takeRateLimit(key: string, maximum: number, seconds: number) {
  const db = database();
  const { rows } = await db.query<{ hits: number }>(`INSERT INTO rate_limits (key, expires_at, hits)
    VALUES ($1, now() + ($2 * interval '1 second'), 1)
    ON CONFLICT (key) DO UPDATE SET hits = CASE WHEN rate_limits.expires_at <= now() THEN 1 ELSE LEAST(rate_limits.hits + 1, 1000000) END,
    expires_at = CASE WHEN rate_limits.expires_at <= now() THEN EXCLUDED.expires_at ELSE rate_limits.expires_at END
    RETURNING hits`, [hashToken(key), seconds]);
  return rows[0].hits <= maximum;
}
