import { randomUUID } from "node:crypto";
import { database, closeDatabase } from "../lib/db";
import { hashPassword } from "../lib/password";
import { loginSchema } from "../lib/validation";

async function main() {
  const { email, password } = loginSchema.parse({ email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD });
  if (password.length < 16) throw new Error("Use uma senha com pelo menos 16 caracteres.");
  const db = database();
  const existing = await db.query<{ id: string }>("SELECT id FROM admins WHERE email = $1", [email]);
  if (existing.rows.length) throw new Error("Este administrador já existe.");
  await db.query("INSERT INTO admins (id, email, password_hash) VALUES ($1,$2,$3)", [randomUUID(), email, await hashPassword(password)]);
  console.log("Administrador criado.");
}
main().catch((error) => { console.error(error); process.exitCode = 1; }).finally(closeDatabase);
