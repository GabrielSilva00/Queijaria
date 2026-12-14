import Link from "next/link";
import { BarChart3, ClipboardList, LayoutDashboard, ListTree, Package, Settings2, CookingPot, QrCode, Utensils } from "lucide-react";
import { Brand } from "@/components/brand";
import { CategoriesEditor, Inventory } from "@/components/admin/inventory";
import { Logout } from "@/components/admin/login";
import { OrdersTable } from "@/components/admin/orders";
import { Dashboard, DateFilter, Reports } from "@/components/admin/reports";
import { StartWaiterOrder, WaiterOrder } from "./waiter-order";
import { TableEditor } from "./table-editor";
import { TableQueue } from "./table-queue";
import { SettingsForm } from "@/components/admin/settings";
import { localDate, type Category, type Order, type Product, type TableOverview, type Settings } from "@/lib/model";


const tabs = [
  { id: "inicio", label: "Visão geral", icon: LayoutDashboard }, { id: "pedidos", label: "Pedidos", icon: ClipboardList },
  { id: "mesas", label: "Mesas", icon: QrCode }, { id: "bancada", label: "Bancada", icon: CookingPot },
  { id: "salao", label: "Garçons", icon: Utensils },
  { id: "produtos", label: "Produtos", icon: Package }, { id: "categorias", label: "Categorias", icon: ListTree },
  { id: "configuracoes", label: "Configurações", icon: Settings2 }, { id: "relatorios", label: "Relatórios", icon: BarChart3 },
] as const;

function validDate(value: string | undefined) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const date = new Date(value + "T00:00:00Z");
  return Number.isFinite(date.getTime()) && date.toISOString().startsWith(value) && value >= "2000-01-01" ? value : undefined;
}

export type AdminParams = { tab?: string; from?: string; to?: string; mesa?: string };

export function adminWindow(params: AdminParams) {
  const now = new Date();
  const today = localDate(now);
  const recentFrom = localDate(new Date(now.valueOf() - 29 * 86_400_000));
  const tabId = tabs.find((item) => item.id === params.tab)?.id ?? tabs[0].id;
  const tableId = typeof params.mesa === "string" && /^[0-9a-f-]{36}$/i.test(params.mesa) ? params.mesa : undefined;
  return { tabId, today, recentFrom, tableId, to: validDate(params.to) ?? today, from: validDate(params.from) ?? recentFrom };
}

export function AdminContent({ window, settings, datedOrders, groups, listings, tables = [], demo = false, local = false }: {
  window: ReturnType<typeof adminWindow>; settings: Settings; datedOrders: Order[];
  groups: Category[]; listings: Product[]; tables?: TableOverview[]; demo?: boolean; local?: boolean;
}) {
  const { tabId, today, from, to, tableId } = window;
  const orderingTable = tabId === "salao" ? tables.find((table) => table.id === tableId && table.active) : undefined;
  const tab = tabs.find((item) => item.id === tabId) ?? tabs[0];
  return <>
    <header className="admin-top"><div className="wide-shell"><Brand logo={settings.logo} name={settings.name} />
      <div><Link href="/" className="text-link">Ver loja</Link>{!local && <Logout />}</div>
    </div></header>
    <div className="wide-shell admin-grid">
      <aside className="admin-sidebar"><strong>Administração</strong>
        <nav aria-label="Administração">{tabs.map((item) => <Link key={item.id} href={item.id === "inicio" ? "/admin" : "/admin?tab=" + item.id}
          aria-current={tab.id === item.id ? "page" : undefined}><item.icon size={18} /> {item.label}</Link>)}</nav>
        {(settings.demo || demo) && <p className="demo-note">{local ? "Demonstração neste navegador" : "Demonstração"}</p>}
      </aside>
      <section className="admin-content stack">
        <h1>{tab.label}</h1>
        {tab.id === "inicio" && <Dashboard today={datedOrders.filter((order) => localDate(new Date(order.createdAt)) === today)} recent={datedOrders} />}
        {(tab.id === "pedidos" || tab.id === "relatorios") && <DateFilter from={from} to={to} tab={tab.id} />}
        {(tab.id === "pedidos" || tab.id === "relatorios") && from > to && <p className="error" role="alert">A data inicial precisa ser anterior à data final.</p>}
        {tab.id === "pedidos" && <OrdersTable orders={datedOrders} />}
        {tab.id === "relatorios" && <Reports orders={datedOrders} />}
        {tab.id === "mesas" && <TableEditor tables={tables} local={local} />}
        {orderingTable && <WaiterOrder key={orderingTable.id} table={orderingTable} categories={groups} products={listings} settings={settings} local={local} />}
        {tab.id === "salao" && !orderingTable && <>
          {tableId && <p className="error" role="alert">Esta mesa está indisponível. Selecione outra mesa.</p>}
          <StartWaiterOrder tables={tables} />
        </>}
        {(tab.id === "bancada" || tab.id === "salao") && !orderingTable && <TableQueue orders={datedOrders} room={tab.id === "salao"} local={local} />}
        {tab.id === "produtos" && <Inventory products={listings} categories={groups} />}
        {tab.id === "categorias" && <CategoriesEditor categories={groups} products={listings} />}
        {tab.id === "configuracoes" && <SettingsForm settings={settings} local={local} />}
      </section>
    </div>
  </>;
}
