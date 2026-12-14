import { z } from "zod";
import { categorySlug, priceOrder, StoreError } from "./order-rules";
import { checkVisitCanClose, checkWaiterGuest, tableOverview } from "./table-visits";
import { nextStatuses, resolveTable } from "./model";
import { categorySchema, checkoutSchema, closeVisitSchema, productSchema, settingsSchema, statusSchema, serviceTableSchema, tableOrderSchema, waiterOrderSchema } from "./validation";
import { updateDemo } from "./demo-storage";

const idSchema = z.object({ id: z.uuid() });
const optionalId = { id: z.uuid().optional() };

export async function postDemo(path: string, payload: unknown) {
  try {
    return await updateDemo((state) => {
      switch (path) {
        case "orders":
        case "table-orders":
        case "admin/table-orders": {
          const tableInput = path === "table-orders" ? tableOrderSchema.parse(payload)
            : path === "admin/table-orders" ? waiterOrderSchema.parse(payload) : undefined;
          const tableId = tableInput && ("tableId" in tableInput ? tableInput.tableId
            : resolveTable(state.tables, tableInput.code)?.tableId);
          const table = state.tables.find((item) => item.id === tableId && item.active);
          const order = tableInput ? {
            ...tableInput, fulfillment: "table" as const, payment: "onsite" as const,
            customer: { name: tableInput.guestName, phone: "" }, address: null,
          } : checkoutSchema.parse(payload);
          const existing = state.orders.find((item) => item.id === state.tokens[order.requestKey]);
          if (existing) return { token: order.requestKey, number: existing.number };
          if (tableInput && !table) throw new StoreError("O acesso a esta mesa expirou ou foi desativado.");
          if (table && tableInput && "tableId" in tableInput) {
            checkWaiterGuest(table, tableInput, tableOverview(table, state.orders).guestNames);
          }
          const price = priceOrder(order, state.settings, state.products);
          const id = crypto.randomUUID();
          const number = String(state.orders.reduce((max, item) => Math.max(max, Number(item.number)), 0) + 1);
          const at = new Date().toISOString();
          if (table) table.visitId ??= crypto.randomUUID();
          state.orders.unshift({
            id, number, createdAt: at, status: "received", demo: true, customer: order.customer,
            fulfillment: order.fulfillment, address: order.fulfillment === "delivery" ? order.address ?? null : null,
            payment: order.payment, notes: order.notes, discount: 0, tableNumber: table?.number, tableVisitId: table?.visitId,
            history: [{ status: "received", at }], ...price,
          });
          state.tokens[order.requestKey] = id;
          return { token: order.requestKey, number };
        }
        case "admin/status": {
          const { id, status } = idSchema.extend({ status: statusSchema }).parse(payload);
          const order = state.orders.find((item) => item.id === id);
          if (!order) throw new StoreError("Pedido não encontrado.");
          if (order.status === status) break;
          if (!nextStatuses(order.status, order.fulfillment).includes(status)) throw new StoreError("Este pedido mudou. Atualize a página.");
          order.status = status;
          order.history.push({ status, at: new Date().toISOString() });
          break;
        }
        case "admin/products": {
          const { id = crypto.randomUUID(), ...input } = productSchema.extend(optionalId).parse(payload);
          const category = state.categories.find((item) => item.id === input.categoryId);
          if (!category) throw new StoreError("A categoria selecionada não existe.");
          state.products = [...state.products.filter((item) => item.id !== id), { ...input, id, category: category.name, demo: true }]
            .sort((a, b) => Number(b.featured) - Number(a.featured) || a.name.localeCompare(b.name, "pt-BR"));
          break;
        }
        case "admin/products/delete": {
          const { id } = idSchema.parse(payload);
          state.products = state.products.filter((item) => item.id !== id);
          break;
        }
        case "admin/categories": {
          const { id = crypto.randomUUID(), name } = categorySchema.extend(optionalId).parse(payload);
          const slug = categorySlug(name);
          if (state.categories.some((item) => item.id !== id && item.slug === slug)) throw new StoreError("Já existe uma categoria com esse nome.");
          state.categories = [...state.categories.filter((item) => item.id !== id), { id, name, slug }]
            .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
          state.products = state.products.map((item) => item.categoryId === id ? { ...item, category: name } : item);
          break;
        }
        case "admin/categories/delete": {
          const { id } = idSchema.parse(payload);
          if (state.products.some((item) => item.categoryId === id)) throw new StoreError("Mova os produtos desta categoria antes de excluí-la.");
          state.categories = state.categories.filter((item) => item.id !== id);
          break;
        }
        case "admin/tables/close-visit": {
          const { id, visitId } = closeVisitSchema.parse(payload);
          const table = state.tables.find((item) => item.id === id);
          if (!table) throw new StoreError("Mesa não encontrada.");
          checkVisitCanClose(table, visitId, tableOverview(table, state.orders).pendingOrders);
          table.visitId = null;
          break;
        }
        case "admin/tables": {
          const input = serviceTableSchema.parse(payload);
          const prior = state.tables.find((item) => item.id === input.id);
          if (input.id && !prior) throw new StoreError("Mesa não encontrada.");
          if (state.tables.some((item) => item.id !== input.id && item.number === input.number)) {
            throw new StoreError("Já existe uma mesa com esse número.");
          }
          const id = prior?.id ?? crypto.randomUUID();
          const code = input.rotate === "table" ? crypto.randomUUID() : prior?.code ?? crypto.randomUUID();
          const tabletCode = !input.tablet ? null : input.rotate === "tablet" ? crypto.randomUUID()
            : prior?.tabletCode ?? crypto.randomUUID();
          state.tables = [...state.tables.filter((item) => item.id !== id), { id, number: input.number, active: input.active, code, tabletCode, visitId: prior?.visitId ?? null }]
            .sort((a, b) => a.number - b.number);
          break;
        }
        case "admin/settings":
          state.settings = { ...settingsSchema.parse(payload), demo: true };
          break;
        default:
          throw new StoreError("Operação indisponível na demonstração.");
      }
      return { ok: true };
    });
  } catch (error) {
    if (error instanceof z.ZodError) throw new Error(error.issues[0]?.message ?? "Confira os dados enviados.");
    throw error;
  }
}
