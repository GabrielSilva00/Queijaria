import { redirect } from "next/navigation";
import { AdminContent, adminWindow, type AdminParams } from "@/components/admin/admin-content";
import { DemoAdmin } from "@/components/admin/demo-admin";
import { currentAdmin } from "@/lib/auth";
import { usesDemoJson } from "@/lib/storage-mode";
import { categories, getSettings, orders, products } from "@/lib/store";

export default async function AdminPage({ searchParams }: { searchParams: Promise<AdminParams> }) {
  const window = adminWindow(await searchParams);
  if (usesDemoJson()) return <DemoAdmin window={window} />;
  const admin = await currentAdmin();
  if (!admin) redirect("/?painel=1");
  const { tabId, today, recentFrom, from, to } = window;
  const [settings, datedOrders, groups, listings] = await Promise.all([
    getSettings(),
    tabId === "inicio" ? orders(recentFrom, today) : tabId === "pedidos" || tabId === "relatorios" ? orders(from, to) : [],
    tabId === "produtos" || tabId === "categorias" ? categories() : [],
    tabId === "produtos" || tabId === "categorias" ? products(true) : [],
  ]);
  return <AdminContent window={window} settings={settings} datedOrders={datedOrders} groups={groups} listings={listings} demo={admin.demo} />;
}
