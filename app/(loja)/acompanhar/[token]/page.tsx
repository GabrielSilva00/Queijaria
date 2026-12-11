import Link from "next/link";
import { CheckCircle2, MessageCircle } from "lucide-react";
import { notFound } from "next/navigation";
import { OrderSummary, StatusBadge } from "@/components/order-summary";
import { TrackActions } from "@/components/track-actions";
import { dateTime, money, orderNumber, statusLabels, whatsappLink } from "@/lib/model";
import { getSettings, trackedOrder } from "@/lib/store";

export const metadata = { title: "Acompanhar pedido", robots: { index: false, follow: false } };

export default async function TrackingPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const [order, settings] = await Promise.all([trackedOrder(token), getSettings()]);
  if (!order) notFound();
  const summary = [`Pedido ${orderNumber(order.number)}${order.demo ? " (demonstração)" : ""}`,
    ...order.items.map((item) => `${item.quantity} × ${item.name} (${item.variant})`), `Total: ${money(order.total)}`].join("\n");
  return <section className="shell section tracking">
    <div className="track-heading"><CheckCircle2 size={34} /><div>
      <span className="eyebrow">Acompanhe seu pedido</span><h1>Pedido {orderNumber(order.number)}</h1>
      <p>{order.customer.name}, seu pedido foi registrado.</p>
    </div></div>
    {order.demo && <p className="demo-note">Pedido de demonstração. Nenhum pagamento é devido.</p>}
    <div className="checkout-grid">
      <div className="panel stack"><div className="section-heading"><h2>Andamento</h2><StatusBadge status={order.status} /></div>
        <ol className="timeline">{order.history.map((entry, index) => <li key={index}>
          <strong>{statusLabels[entry.status]}</strong><time dateTime={entry.at}>{dateTime(entry.at)}</time>
        </li>)}</ol>
        <TrackActions />
        <p className="muted">Guarde este link para acompanhar o pedido. Quem tiver o link pode ver os detalhes.</p>
      </div>
      <div className="panel stack">
        <h2>Resumo</h2><OrderSummary order={order} />
        {order.payment === "pix" && settings.pixInstructions && <p className="demo-note">{settings.pixInstructions}</p>}
        <a className="text-link" href={settings.whatsapp && !order.demo ? whatsappLink(settings.whatsapp, summary) : "https://wa.me/?text=" + encodeURIComponent(summary)}
          target="_blank" rel="noreferrer"><MessageCircle size={17} /> Compartilhar resumo pelo WhatsApp</a>
      </div>
    </div>
    <Link className="text-link" href="/catalogo">Voltar ao catálogo</Link>
  </section>;
}
