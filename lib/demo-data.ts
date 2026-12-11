import fixture from "@/data/demo.json";
import type { Category, Order, Product, Settings } from "./model";

export type DemoState = {
  settings: Settings;
  categories: Category[];
  products: Product[];
  orders: Order[];
  tokens: Record<string, string>;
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
