import { createHash, randomUUID } from "node:crypto";
import type { z } from "zod";
import { database, transaction, type Database } from "./db";
import { type Category, type Order, type OrderItem, type Product, type Settings, type Status, nextStatuses } from "./model";
import { type categorySchema, type checkoutSchema, type productSchema } from "./validation";

export class StoreError extends Error {
  constructor(message: string, readonly status = 400) { super(message); }
}

export const defaultSettings: Settings = {
  name: "Queijaria DalBello", logo: "", phone: "", whatsapp: "", address: "", hours: "",
  maps: "", instagram: "", story: "", demo: false, accepting: false,
  message: "Os pedidos online estão indisponíveis no momento.", fulfillment: ["pickup"], payments: ["card"],
  deliveryFee: 0, minimum: 0, pixInstructions: "",
};

const orderColumns = `id, number::text, created_at AS "createdAt", status, demo, customer, fulfillment,
  address, payment, items, notes, subtotal, fee, discount, total, history`;
const productColumns = `p.id, p.category_id AS "categoryId", c.name AS category, p.name, p.description,
  p.image, p.active, p.available, p.featured, p.demo, p.variants`;

export const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export async function getSettings(db = database(), lock = false) {
  const { rows } = await db.query<{ value: Settings }>("SELECT value FROM settings WHERE id = true" + (lock ? " FOR SHARE" : ""));
  return rows[0]?.value ?? defaultSettings;
}

export async function saveSettings(value: Settings) {
  await database().query("INSERT INTO settings (value) VALUES ($1) ON CONFLICT (id) DO UPDATE SET value = EXCLUDED.value", [JSON.stringify(value)]);
}

export async function categories() {
  return (await database().query<Category>("SELECT id, name, slug FROM categories ORDER BY name")).rows;
}

export async function products(all = false) {
  return (await database().query<Product>(`SELECT ${productColumns} FROM products p
    JOIN categories c ON p.category_id = c.id ${all ? "" : "WHERE p.active"}
    ORDER BY p.featured DESC, p.name`)).rows;
}

export async function writeProduct(input: z.infer<typeof productSchema>, id?: string) {
  id ??= randomUUID();
  try {
    await database().query(`INSERT INTO products (id, category_id, name, description, image, active, available, featured, demo, variants)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
      ON CONFLICT (id) DO UPDATE SET category_id = EXCLUDED.category_id, name = EXCLUDED.name,
      description = EXCLUDED.description, image = EXCLUDED.image, active = EXCLUDED.active,
      available = EXCLUDED.available, featured = EXCLUDED.featured, demo = EXCLUDED.demo, variants = EXCLUDED.variants`,
    [id, input.categoryId, input.name, input.description, input.image, input.active, input.available, input.featured, input.demo, JSON.stringify(input.variants)]);
  } catch (error) {
    if (sqlCode(error) === "23503") throw new StoreError("A categoria selecionada não existe.");
    throw error;
  }
}

const sqlCode = (error: unknown) => typeof error === "object" && error && "code" in error ? error.code : null;

export async function writeCategory(input: z.infer<typeof categorySchema>, id?: string) {
  const slug = input.name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  if (!slug) throw new StoreError("Use letras ou números no nome da categoria.");
  try {
    await database().query(`INSERT INTO categories (id, name, slug) VALUES ($1,$2,$3)
      ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, slug = EXCLUDED.slug`, [id ?? randomUUID(), input.name, slug]);
  } catch (error) {
    if (sqlCode(error) === "23505") throw new StoreError("Já existe uma categoria com esse nome.", 409);
    throw error;
  }
}

export async function removeCategory(id: string) {
  try {
    await database().query("DELETE FROM categories WHERE id = $1", [id]);
  } catch (error) {
    if (sqlCode(error) === "23503") throw new StoreError("Mova os produtos desta categoria antes de excluí-la.", 409);
    throw error;
  }
}

export async function removeProduct(id: string) {
  await database().query("DELETE FROM products WHERE id = $1", [id]);
}

export async function checkout(input: z.infer<typeof checkoutSchema>) {
  return transaction(async (db) => {
    const tokenHash = hashToken(input.requestKey);
    const existing = await findOrderByHash(tokenHash, db);
    if (existing) return { token: input.requestKey, number: existing.number };
    const settings = await getSettings(db, true);
    if (!settings.accepting) throw new StoreError(settings.message || "Os pedidos estão indisponíveis.", 409);
    if (!settings.fulfillment.includes(input.fulfillment)) throw new StoreError("Forma de recebimento indisponível.");
    if (!settings.payments.includes(input.payment)) throw new StoreError("Forma de pagamento indisponível.");

    const ids = [...new Set(input.lines.map((line) => line.productId))];
    const { rows } = await db.query<Product>(`SELECT ${productColumns} FROM products p JOIN categories c
      ON p.category_id = c.id WHERE p.id = ANY($1::uuid[]) ORDER BY p.id FOR SHARE OF p`, [ids]);
    const byId = new Map(rows.map((product) => [product.id, product]));
    const items: OrderItem[] = input.lines.map((line) => {
      const product = byId.get(line.productId);
      const variant = product?.variants.find((option) => option.id === line.variantId);
      if (!product?.active || !product.available || !variant) {
        throw new StoreError("Um item ficou indisponível. Atualize o carrinho antes de continuar.", 409);
      }
      return { ...line, name: product.name, variant: variant.label, unitPrice: variant.price };
    });
    const subtotal = items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
    if (subtotal < settings.minimum) throw new StoreError("O subtotal está abaixo do valor mínimo de pedido.");
    const fee = input.fulfillment === "delivery" ? settings.deliveryFee : 0;
    if (input.quote && (input.quote.subtotal !== subtotal || input.quote.fee !== fee)) {
      throw new StoreError("O preço dos produtos ou da entrega mudou. Recarregue a página e confira o novo total.", 409);
    }
    const history = [{ status: "received", at: new Date().toISOString() }];
    const { rows: inserted } = await db.query<{ number: string }>(`INSERT INTO orders
      (id, token_hash, status, demo, customer, fulfillment, address, payment, items, notes, subtotal, fee, total, history)
      VALUES ($1,$2,'received',$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
      ON CONFLICT (token_hash) DO NOTHING RETURNING number::text`,
    [randomUUID(), tokenHash, settings.demo, JSON.stringify(input.customer), input.fulfillment,
      input.fulfillment === "delivery" ? JSON.stringify(input.address) : null, input.payment, JSON.stringify(items),
      input.notes, subtotal, fee, subtotal + fee, JSON.stringify(history)]);
    const number = inserted[0]?.number ?? (await findOrderByHash(tokenHash, db))?.number;
    if (!number) throw new Error("Pedido sem número.");
    return { token: input.requestKey, number };
  });
}

async function findOrderByHash(hash: string, db = database()) {
  return (await db.query<Order>(`SELECT ${orderColumns} FROM orders WHERE token_hash = $1`, [hash])).rows[0];
}

export async function trackedOrder(token: string) {
  if (!/^[0-9a-f-]{36}$/i.test(token)) return undefined;
  return findOrderByHash(hashToken(token));
}

export async function orders(from: string, to: string) {
  return (await database().query<Order>(`SELECT ${orderColumns} FROM orders
    WHERE created_at >= ($1::date::timestamp AT TIME ZONE 'America/Sao_Paulo')
    AND created_at < (($2::date + 1)::timestamp AT TIME ZONE 'America/Sao_Paulo')
    ORDER BY created_at DESC`, [from, to])).rows;
}

export async function changeStatus(id: string, status: Status) {
  await transaction(async (db) => {
    const { rows } = await db.query<Order>(`SELECT ${orderColumns} FROM orders WHERE id = $1 FOR UPDATE`, [id]);
    const order = rows[0];
    if (!order) throw new StoreError("Pedido não encontrado.", 404);
    if (status === order.status) return;
    if (!nextStatuses(order.status, order.fulfillment).includes(status)) throw new StoreError("Este pedido mudou. Atualize a página.", 409);
    const history = [...order.history, { status, at: new Date().toISOString() }];
    await db.query("UPDATE orders SET status = $1, history = $2 WHERE id = $3", [status, JSON.stringify(history), id]);
  });
}
