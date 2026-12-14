import type { Order, ServiceTable, TableOverview } from "./model";
import { StoreError } from "./order-rules";

type VisitOrder = Pick<Order, "customer" | "status"> & { tableNumber?: number | null };

export const orderPending = (order: Pick<Order, "status">) => order.status !== "completed" && order.status !== "cancelled";

export function visitSummary(orders: VisitOrder[]) {
  const names = new Map<string, string>();
  let pendingOrders = 0;
  for (const order of orders) {
    if (orderPending(order)) pendingOrders++;
    const name = order.customer.name.trim();
    // Earlier table orders used the table label in place of a guest name.
    if (name && name !== "Mesa " + order.tableNumber) {
      const key = name.normalize().toLocaleLowerCase("pt-BR");
      if (!names.has(key)) names.set(key, name);
    }
  }
  return { guestNames: Array.from(names.values()).sort((a, b) => a.localeCompare(b, "pt-BR")), pendingOrders };
}

export function tableOverview(table: ServiceTable, orders: Order[]): TableOverview {
  return {
    ...table,
    ...visitSummary(table.visitId ? orders.filter((order) => order.tableVisitId === table.visitId) : []),
  };
}

export function checkWaiterGuest(
  table: ServiceTable,
  guest: { visitId: string | null; guestName: string; guestMode: "existing" | "new" },
  guestNames: string[],
) {
  if ((table.visitId ?? null) !== guest.visitId) {
    throw new StoreError("O atendimento desta mesa mudou. Atualize a página e selecione o cliente novamente.", 409);
  }
  if (guest.guestMode === "existing" && !guestNames.includes(guest.guestName)) {
    throw new StoreError("Este nome não faz parte do atendimento atual da mesa.", 409);
  }
}

export function checkVisitCanClose(table: ServiceTable, visitId: string, pendingOrders: number) {
  if (!table.visitId) return;
  if (table.visitId !== visitId) throw new StoreError("O atendimento desta mesa mudou. Atualize a página.", 409);
  if (pendingOrders) throw new StoreError("Marque os pedidos pendentes como servidos ou cancelados antes de liberar a mesa.", 409);
}
