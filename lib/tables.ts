import { randomUUID } from "node:crypto";
import { z } from "zod";
import { database, transaction, type Database } from "./db";
import { resolveTable, type Order, type ServiceTable, type TableOverview } from "./model";
import { StoreError } from "./order-rules";
import { checkVisitCanClose, visitSummary } from "./table-visits";
import type { serviceTableSchema } from "./validation";

const columns = 'id, number, active, code, tablet_code AS "tabletCode", visit_id AS "visitId"';

export async function serviceTables() {
  return (await database().query<ServiceTable>(`SELECT ${columns} FROM service_tables ORDER BY number`)).rows;
}

export async function serviceTableOverviews(): Promise<TableOverview[]> {
  const { rows } = await database().query<ServiceTable & { visitOrders: VisitOrder[] }>(`
    SELECT ${columns}, COALESCE((
      SELECT jsonb_agg(jsonb_build_object('customer', o.customer, 'status', o.status, 'tableNumber', o.table_number))
      FROM orders o WHERE o.table_visit_id = service_tables.visit_id
    ), '[]'::jsonb) AS "visitOrders"
    FROM service_tables ORDER BY number`);
  return rows.map(({ visitOrders, ...table }) => ({ ...table, ...visitSummary(visitOrders) }));
}

type VisitOrder = Pick<Order, "customer" | "status" | "tableNumber">;

export async function ordersAtVisit(visitId: string | null | undefined, db: Database) {
  if (!visitId) return [];
  return (await db.query<VisitOrder>(`SELECT customer, status, table_number AS "tableNumber"
    FROM orders WHERE table_visit_id = $1`, [visitId])).rows;
}

export async function tableForOrder(access: { code: string } | { tableId: string }, db: Database, lock = false) {
  const byCode = "code" in access;
  const ref = byCode ? access.code : access.tableId;
  if (!z.uuid().safeParse(ref).success) return undefined;
  const { rows } = await db.query<ServiceTable>(`SELECT ${columns} FROM service_tables
    WHERE active AND (${byCode ? "code = $1 OR tablet_code = $1" : "id = $1"})${lock ? " FOR UPDATE" : ""}`, [ref]);
  return rows[0];
}

export async function tableAccess(code: string) {
  const table = await tableForOrder({ code }, database());
  return table ? resolveTable([table], code.toLowerCase()) : undefined;
}

export async function closeTableVisit(id: string, visitId: string) {
  await transaction(async (db) => {
    const { rows: [table] } = await db.query<ServiceTable>(
      `SELECT ${columns} FROM service_tables WHERE id = $1 FOR UPDATE`, [id],
    );
    if (!table) throw new StoreError("Mesa não encontrada.", 404);
    const { pendingOrders } = visitSummary(await ordersAtVisit(table.visitId, db));
    checkVisitCanClose(table, visitId, pendingOrders);
    if (table.visitId) await db.query("UPDATE service_tables SET visit_id = NULL WHERE id = $1", [id]);
  });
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
