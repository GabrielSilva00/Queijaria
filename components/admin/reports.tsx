import { localDate, money, type Order } from "@/lib/model";
import { OrdersTable } from "./orders";

export function DateFilter({ from, to, tab }: { from: string; to: string; tab: string }) {
  return <form action="/admin" className="admin-filters date-filter">
    <input type="hidden" name="tab" value={tab} />
    <label className="field compact">De<input type="date" name="from" defaultValue={from} max={localDate()} required /></label>
    <label className="field compact">Até<input type="date" name="to" defaultValue={to} max={localDate()} required /></label>
    <button type="submit" className="button outline">Filtrar período</button>
  </form>;
}

function Stats({ stats }: { stats: [string, string | number][] }) {
  return <div className="stats-grid">{stats.map(([label, value]) => <div className="stat" key={label}><span>{label}</span><strong>{value}</strong></div>)}</div>;
}

export function Dashboard({ today, recent }: { today: Order[]; recent: Order[] }) {
  const count = (status: Order["status"]) => today.filter((order) => order.status === status).length;
  const revenue = today.reduce((sum, order) => sum + (order.status === "completed" ? order.total : 0), 0);
  return <div className="stack dashboard">
    <Stats stats={[
      ["Pedidos recebidos hoje", today.length], ["Aguardando confirmação", count("received")],
      ["Em preparação", count("preparing")], ["Prontos ou em rota", count("ready") + count("out")],
      ["Concluídos hoje", count("completed")], ["Faturamento do dia", money(revenue)],
    ]} />
    <section className="stack"><div className="section-heading"><h2>Últimos pedidos</h2><span className="muted">Últimos 30 dias</span></div>
      <OrdersTable orders={recent.slice(0, 8)} searchable={false} />
    </section>
  </div>;
}

export function Reports({ orders }: { orders: Order[] }) {
  const completed = orders.filter((order) => order.status === "completed");
  const cancelled = orders.filter((order) => order.status === "cancelled");
  const products = new Map<string, { name: string; quantity: number; total: number }>();
  const days = new Map<string, { quantity: number; total: number }>();
  let revenue = 0;
  for (const order of completed) {
    revenue += order.total;
    const day = localDate(new Date(order.createdAt));
    const dayTotals = days.get(day) ?? { quantity: 0, total: 0 };
    dayTotals.quantity += 1;
    dayTotals.total += order.total;
    days.set(day, dayTotals);
    for (const item of order.items) {
      const row = products.get(item.productId) ?? { name: item.name, quantity: 0, total: 0 };
      row.quantity += item.quantity;
      row.total += item.quantity * item.unitPrice;
      products.set(item.productId, row);
    }
  }
  const sortedProducts = [...products.values()].sort((first, second) => second.quantity - first.quantity);
  return <div className="stack dashboard">
    <Stats stats={[["Pedidos no período", orders.length], ["Concluídos", completed.length],
      ["Cancelados", cancelled.length], ["Faturamento", money(revenue)]]} />
    <p className="muted">O faturamento e os produtos vendidos consideram pedidos concluídos.</p>
    <div className="reports-grid">
      <section className="stack"><h2>Produtos mais vendidos</h2>
        <div className="table-wrap"><table><thead><tr><th>Produto</th><th>Unidades</th><th>Valor dos itens</th></tr></thead><tbody>
          {sortedProducts.map((row, index) => <tr key={index}><td>{row.name}</td><td>{row.quantity}</td><td>{money(row.total)}</td></tr>)}
          {!sortedProducts.length && <tr><td colSpan={3}>Sem vendas no período.</td></tr>}
        </tbody></table></div>
      </section>
      <section className="stack"><h2>Vendas por dia</h2>
        <div className="table-wrap"><table><thead><tr><th>Dia</th><th>Concluídos</th><th>Faturamento</th></tr></thead><tbody>
          {[...days].map(([day, row]) => <tr key={day}><td>{day.split("-").reverse().join("/")}</td><td>{row.quantity}</td><td>{money(row.total)}</td></tr>)}
          {!days.size && <tr><td colSpan={3}>Sem vendas no período.</td></tr>}
        </tbody></table></div>
      </section>
    </div>
  </div>;
}
