"use client";

import { ArrowUpRight, MessageCircle, Search } from "lucide-react";
import { useState } from "react";
import { dateTime, digits, fulfillmentLabels, money, nextStatuses, orderNumber, paymentLabels, statusLabel, statusLabels, type Order } from "@/lib/model";
import { whatsappLink } from "@/lib/model";
import { OrderSummary, StatusBadge } from "../order-summary";
import { Dialog } from "../dialog";
import { useMutation } from "./mutation";

export function OrdersTable({ orders, searchable = true }: { orders: Order[]; searchable?: boolean }) {
  const [selected, setSelected] = useState("");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const order = orders.find((item) => item.id === selected);
  const needle = query.trim().toLowerCase();
  const filtered = orders.filter((order) =>
    (!status || order.status === status) &&
    (!needle || `${orderNumber(order.number)} ${order.customer.name} ${order.customer.phone}`.toLowerCase().includes(needle)));

  return <>
    {searchable && <div className="admin-filters">
      <label className="search"><Search size={17} /><span className="sr-only">Buscar pedidos</span>
        <input type="search" placeholder="Número, nome ou telefone" value={query} onChange={(event) => setQuery(event.target.value)} /></label>
      <label className="field compact"><span className="sr-only">Filtrar por status</span><select value={status} onChange={(event) => setStatus(event.target.value)}>
        <option value="">Todos os status</option>{Object.entries(statusLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
      </select></label>
    </div>}
    {filtered.length ? <div className="table-wrap"><table><thead><tr>
      <th>Pedido</th><th>Cliente</th><th>Data e horário</th><th>Recebimento</th><th>Pagamento</th><th>Total</th><th>Status</th>
    </tr></thead><tbody>{filtered.map((order) => <tr key={order.id}>
      <td><button type="button" className="text-link" onClick={() => setSelected(order.id)}>{orderNumber(order.number)} <ArrowUpRight size={14} /></button></td>
      <td>{order.customer.name}{order.demo && <span className="table-sub">Demonstração</span>}</td>
      <td>{dateTime(order.createdAt)}</td><td>{order.fulfillment === "table" ? "Mesa " + order.tableNumber : fulfillmentLabels[order.fulfillment]}</td><td>{paymentLabels[order.payment]}</td>
      <td>{money(order.total)}</td><td><StatusBadge status={order.status} fulfillment={order.fulfillment} /></td>
    </tr>)}</tbody></table></div> : <div className="empty"><p>Nenhum pedido encontrado.</p></div>}
    <Dialog title={order ? "Pedido " + orderNumber(order.number) : "Detalhes do pedido"} open={Boolean(order)} onClose={() => setSelected("")}>
      {order && <OrderDetail key={order.id} order={order} />}
    </Dialog>
  </>;
}

function OrderDetail({ order }: { order: Order }) {
  const { error, success, pending, run } = useMutation();
  const [confirmCancel, setConfirmCancel] = useState(false);
  const choices = nextStatuses(order.status, order.fulfillment);
  const address = order.address;
  return <div className="stack">
    <div className="section-heading"><StatusBadge status={order.status} fulfillment={order.fulfillment} /><span className="muted">{dateTime(order.createdAt)}</span></div>
    {order.demo && <p className="demo-note">Pedido de demonstração.</p>}
    <section><h3>Cliente</h3><p>{order.customer.name}{order.customer.phone && " · " + order.customer.phone}</p>
      {order.customer.email && <p>{order.customer.email}</p>}
      {!order.demo && digits(order.customer.phone).length >= 10 && !/^0+$/.test(digits(order.customer.phone)) && <a className="text-link" href={whatsappLink(order.customer.phone)} target="_blank" rel="noreferrer"><MessageCircle size={16} /> Falar no WhatsApp</a>}
    </section>
    {address && <section><h3>Endereço</h3><p>{address.street}, {address.number} · {address.district} · CEP {address.postalCode}</p>
      {address.extra && <p>Complemento: {address.extra}</p>}{address.reference && <p>Referência: {address.reference}</p>}
    </section>}
    <OrderSummary order={order} />
    <section><h3>Histórico de status</h3>
      <ol className="timeline">{order.history.map((entry, index) => <li key={index}><strong>{statusLabel(entry.status, order.fulfillment)}</strong><time dateTime={entry.at}>{dateTime(entry.at)}</time></li>)}</ol>
    </section>
    {choices.length > 0 && <div className="form-actions">
      <button type="button" className="button" disabled={pending} onClick={() => run("admin/status", { id: order.id, status: choices[0] }, "Status atualizado.")}>
        {pending ? "Salvando…" : statusLabel(choices[0], order.fulfillment)}
      </button>
      <button type="button" className="button danger-outline" disabled={pending}
        onClick={() => confirmCancel ? run("admin/status", { id: order.id, status: "cancelled" }, "Pedido cancelado.") : setConfirmCancel(true)}>
        {confirmCancel ? "Confirmar cancelamento" : "Cancelar pedido"}
      </button>
    </div>}
    {success && <p className="success" role="status">{success}</p>}
    {error && <p className="error" role="alert">{error}</p>}
  </div>;
}
