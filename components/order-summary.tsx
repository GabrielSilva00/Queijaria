import { type Order, money, statusLabel, type Fulfillment, paymentLabels, fulfillmentLabels } from "@/lib/model";

export function StatusBadge({ status, fulfillment = "pickup" }: { status: Order["status"]; fulfillment?: Fulfillment }) {
  return <span className={"status status-" + status}>{statusLabel(status, fulfillment)}</span>;
}

export function OrderSummary({ order }: { order: Order }) {
  return <>
    <ul className="compact-list">{order.items.map((item, index) => <li key={index}><div>
      <strong>{item.quantity} × {item.name}</strong><p>{item.variant}{item.notes && " · " + item.notes}</p>
    </div><span>{money(item.unitPrice * item.quantity)}</span></li>)}</ul>
    <dl className="totals">
      <div><dt>Subtotal</dt><dd>{money(order.subtotal)}</dd></div>
      {order.fulfillment === "delivery" && <div><dt>Entrega</dt><dd>{money(order.fee)}</dd></div>}
      {order.discount > 0 && <div><dt>Desconto</dt><dd>− {money(order.discount)}</dd></div>}
      <div className="summary-total"><dt>Total</dt><dd>{money(order.total)}</dd></div>
      <div><dt>Recebimento</dt><dd>{order.fulfillment === "table" ? "Mesa " + order.tableNumber : fulfillmentLabels[order.fulfillment]}</dd></div>
      <div><dt>Pagamento</dt><dd>{paymentLabels[order.payment]}</dd></div>
    </dl>
    {order.notes && <p className="muted">Observações do pedido: {order.notes}</p>}
  </>;
}
