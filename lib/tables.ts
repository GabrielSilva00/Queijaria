import { randomUUID } from "node:crypto";
import { z } from "zod";
import { database, transaction, type Database } from "./db";
import { resolveTable, type ServiceTable } from "./model";
import { StoreError } from "./order-rules";
import type { serviceTableSchema } from "./validation";

const columns = 'id, number, active, code, tablet_code AS "tabletCode"';

export async function serviceTables() {
  return (await database().query<ServiceTable>(`SELECT ${columns} FROM service_tables ORDER BY number`)).rows;
}

export async function tableAccess(code: string, db = database(), lock = false) {
  if (!z.uuid().safeParse(code).success) return undefined;
  const { rows } = await db.query<ServiceTable>(`SELECT ${columns} FROM service_tables
    WHERE active AND (code = $1 OR tablet_code = $1)${lock ? " FOR SHARE" : ""}`, [code]);
  return resolveTable(rows, code.toLowerCase());
}

export async function saveTable(input: z.infer<typeof serviceTableSchema>) {
  try {
    await transaction(async (db) => {
      if (!input.id) {
        await db.query("INSERT INTO service_tables (id,number,active,code,tablet_code) VALUES ($1,$2,$3,$4,$5)",
          [randomUUID(), input.number, input.active, randomUUID(), input.tablet ? randomUUID() : null]);
        return;
      }

      const result = await db.query<ServiceTable>(`UPDATE service_tables SET number = $2, active = $3,
        code = COALESCE($4::uuid, code),
        tablet_code = CASE WHEN $5::boolean THEN COALESCE($6::uuid, tablet_code, $7::uuid) ELSE NULL END
        WHERE id = $1 RETURNING ${columns}`,
      [input.id, input.number, input.active, input.rotate === "table" ? randomUUID() : null,
        input.tablet, input.rotate === "tablet" ? randomUUID() : null, randomUUID()]);
      if (!result.rows.length) throw new StoreError("Mesa não encontrada.", 404);
    });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "23505") {
      throw new StoreError("Já existe uma mesa com esse número.", 409);
    }
    throw error;
  }
}
