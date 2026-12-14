"use client";

import { useDemoState } from "@/lib/demo-storage";
import { tableOverview } from "@/lib/table-visits";
import { localDate } from "@/lib/model";
import { AdminContent, type adminWindow } from "./admin-content";

export function DemoAdmin({ window }: { window: ReturnType<typeof adminWindow> }) {
  const state = useDemoState();
  const isDashboard = window.tabId === "inicio";
  const from = isDashboard ? window.recentFrom : window.from;
  const to = isDashboard ? window.today : window.to;
  const service = window.tabId === "bancada" || window.tabId === "salao";
  const orders = service ? state.orders.filter((order) => order.fulfillment === "table").reverse() : state.orders.filter((order) => {
    const date = localDate(new Date(order.createdAt));
    return date >= from && date <= to;
  });

  const tables = window.tabId === "mesas" || window.tabId === "salao"
    ? state.tables.map((table) => tableOverview(table, state.orders)) : [];
  return <AdminContent window={window} settings={state.settings} datedOrders={orders}
    groups={state.categories} listings={state.products} tables={tables} local />;
}
