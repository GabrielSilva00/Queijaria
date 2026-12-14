import { redirect } from "next/navigation";
import { AdminContent, adminWindow, type AdminParams } from "@/components/admin/admin-content";
import { DemoAdmin } from "@/components/admin/demo-admin";
import { currentAdmin } from "@/lib/auth";
import { usesDemoJson } from "@/lib/storage-mode";
import { serviceTableOverviews } from "@/lib/tables";
import { categories, getSettings, orders, products, serviceOrders } from "@/lib/store";

export default async function AdminPage({ searchParams }: { searchParams: Promise<AdminParams> }) {
  const window = adminWindow(await searchParams);
  if (usesDemoJson()) return <DemoAdmin window={window} />;
  const admin = await currentAdmin();
  if (!admin) redirect("/?painel=1");
  const { tabId, today, recentFrom, from, to, tableId } = window;
  const ordering = tabId === "salao" && !!tableId;
  const [settings, datedOrders, groups, listings, tables] = await Promise.all([
    getSettings(),
    tabId === "inicio" ? orders(recentFrom, today) : tabId === "pedidos" || tabId === "relatorios" ? orders(from, to) : tabId === "bancada" || tabId === "salao" ? serviceOrders() : [],
    tabId === "produtos" || tabId === "categorias" || ordering ? categories() : [],
    tabId === "produtos" || tabId === "categorias" || ordering ? products(!ordering) : [],
    tabId === "mesas" || tabId === "salao" ? serviceTableOverviews() : [],
  ]);
  return <AdminContent window={window} settings={settings} datedOrders={datedOrders} groups={groups} listings={listings} tables={tables} demo={admin.demo} />;
}
