import fixture from "@/data/demo.json";
import type { Category, Order, Product, ServiceTable, Settings } from "./model";
import { orderPending } from "./table-visits";

export type DemoState = {
  settings: Settings;
  categories: Category[];
  products: Product[];
  orders: Order[];
  tokens: Record<string, string>;
  tables: ServiceTable[];
};

export const demoFixture = fixture as DemoState;

export function newDemoState(now = new Date()): DemoState {
  const at = now.toISOString();
  return {
    ...demoFixture,
    orders: demoFixture.orders.map((order) => ({
      ...order, createdAt: at, history: order.history.map((entry) => ({ ...entry, at })),
    })),
  };
}

export function restoreDemoVisits(state: DemoState): DemoState {
  const assignments = new Map<number, string>();
  const tables = state.tables.map((table) => {
    if (table.visitId !== undefined) return table;
    const open = state.orders.some((order) => order.tableNumber === table.number && !order.tableVisitId && orderPending(order));
    if (open) assignments.set(table.number, table.id);
    return { ...table, visitId: open ? table.id : null };
  });
  const orders = state.orders.map((order) => {
    const id = order.tableNumber && assignments.get(order.tableNumber);
    return id && !order.tableVisitId && orderPending(order) ? { ...order, tableVisitId: id } : order;
  });
  return { ...state, tables, orders };
}
