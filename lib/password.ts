import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const deriveKey = promisify(scrypt);

export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const key = await deriveKey(password, salt, 64) as Buffer;
  return `scrypt:${salt}:${key.toString("hex")}`;
}

export async function verifyPassword(password: string, encoded?: string) {
  const [, salt, hex] = (encoded ?? "").split(":");
  const key = await deriveKey(password, salt || "fixed-salt-for-missing-account", 64) as Buffer;
  const expected = hex ? Buffer.from(hex, "hex") : Buffer.alloc(64);
  return expected.length === key.length && timingSafeEqual(key, expected) && Boolean(encoded);
}
