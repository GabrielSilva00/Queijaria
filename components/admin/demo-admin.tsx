"use client";

import { useDemoState } from "@/lib/demo-storage";
import { localDate } from "@/lib/model";
import { AdminContent, type adminWindow } from "./admin-content";

export function DemoAdmin({ window }: { window: ReturnType<typeof adminWindow> }) {
  const state = useDemoState();
  const isDashboard = window.tabId === "inicio";
  const from = isDashboard ? window.recentFrom : window.from;
  const to = isDashboard ? window.today : window.to;
  const orders = state.orders.filter((order) => {
    const date = localDate(new Date(order.createdAt));
    return date >= from && date <= to;
  });

  return <AdminContent window={window} settings={state.settings} datedOrders={orders}
    groups={state.categories} listings={state.products} local />;
}
