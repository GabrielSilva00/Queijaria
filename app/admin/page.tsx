import Link from "next/link";
import { redirect } from "next/navigation";
import { BarChart3, ClipboardList, LayoutDashboard, ListTree, Package, Settings2 } from "lucide-react";
import { Brand } from "@/components/brand";
import { CategoriesEditor, Inventory } from "@/components/admin/inventory";
import { Logout } from "@/components/admin/login";
import { OrdersTable } from "@/components/admin/orders";
import { Dashboard, DateFilter, Reports } from "@/components/admin/reports";
import { SettingsForm } from "@/components/admin/settings";
import { currentAdmin } from "@/lib/auth";
import { localDate } from "@/lib/model";
import { categories, getSettings, orders, products } from "@/lib/store";

const tabs = [
  { id: "inicio", label: "Visão geral", icon: LayoutDashboard }, { id: "pedidos", label: "Pedidos", icon: ClipboardList },
  { id: "produtos", label: "Produtos", icon: Package }, { id: "categorias", label: "Categorias", icon: ListTree },
  { id: "configuracoes", label: "Configurações", icon: Settings2 }, { id: "relatorios", label: "Relatórios", icon: BarChart3 },
] as const;

function validDate(value: string | undefined) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const date = new Date(value + "T00:00:00Z");
  return Number.isFinite(date.getTime()) && date.toISOString().startsWith(value) && value >= "2000-01-01" ? value : undefined;
}

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ tab?: string; from?: string; to?: string }> }) {
  const admin = await currentAdmin();
  if (!admin) redirect("/?painel=1");
  const params = await searchParams;
  const tab = tabs.find((item) => item.id === params.tab) ?? tabs[0];
  const now = new Date();
  const today = localDate(now);
  const recentFrom = localDate(new Date(now.valueOf() - 29 * 86_400_000));
  const to = validDate(params.to) ?? today;
  const from = validDate(params.from) ?? recentFrom;
  const [settings, datedOrders, groups, listings] = await Promise.all([
    getSettings(),
    tab.id === "inicio" ? orders(recentFrom, today) : tab.id === "pedidos" || tab.id === "relatorios" ? orders(from, to) : [],
    tab.id === "produtos" || tab.id === "categorias" ? categories() : [],
    tab.id === "produtos" || tab.id === "categorias" ? products(true) : [],
  ]);

  return <>
    <header className="admin-top"><div className="wide-shell"><Brand logo={settings.logo} name={settings.name} />
      <div><Link href="/" className="text-link">Ver loja</Link><Logout /></div>
    </div></header>
    <div className="wide-shell admin-grid">
      <aside className="admin-sidebar"><strong>Administração</strong>
        <nav aria-label="Administração">{tabs.map((item) => <Link key={item.id} href={item.id === "inicio" ? "/admin" : "/admin?tab=" + item.id}
          aria-current={tab.id === item.id ? "page" : undefined}><item.icon size={18} /> {item.label}</Link>)}</nav>
        {(settings.demo || admin.demo) && <p className="demo-note">Demonstração</p>}
      </aside>
      <section className="admin-content stack">
        <h1>{tab.label}</h1>
        {tab.id === "inicio" && <Dashboard today={datedOrders.filter((order) => localDate(new Date(order.createdAt)) === today)} recent={datedOrders} />}
        {(tab.id === "pedidos" || tab.id === "relatorios") && <DateFilter from={from} to={to} tab={tab.id} />}
        {(tab.id === "pedidos" || tab.id === "relatorios") && from > to && <p className="error" role="alert">A data inicial precisa ser anterior à data final.</p>}
        {tab.id === "pedidos" && <OrdersTable orders={datedOrders} />}
        {tab.id === "relatorios" && <Reports orders={datedOrders} />}
        {tab.id === "produtos" && <Inventory products={listings} categories={groups} />}
        {tab.id === "categorias" && <CategoriesEditor categories={groups} products={listings} />}
        {tab.id === "configuracoes" && <SettingsForm settings={settings} />}
      </section>
    </div>
  </>;
}
