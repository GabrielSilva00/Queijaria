"use client";

import { RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useTransition } from "react";
import { dateTime, nextStatuses, orderNumber, statusLabel, type Order } from "@/lib/model";
import { StatusBadge } from "../order-summary";
import { useMutation } from "./mutation";

export function TableQueue({ orders, room, local }: { orders: Order[]; room: boolean; local: boolean }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  useEffect(() => {
    if (local) return;
    const interval = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, 5000);
    const refresh = () => { if (document.visibilityState === "visible") router.refresh(); };
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [local, router]);

  const visible = room
    ? orders.filter((order) => ["ready", "preparing", "confirmed", "received"].includes(order.status))
      .sort((a, b) => Number(b.status === "ready") - Number(a.status === "ready"))
    : orders.filter((order) => ["received", "confirmed", "preparing"].includes(order.status));

  return <div className="stack">
    <div className="section-heading">
      <p role="status">{visible.length} {visible.length === 1 ? "pedido na fila" : "pedidos na fila"}</p>
      {!local && <button className="button outline small" type="button" disabled={pending} onClick={() => startTransition(() => router.refresh())}>
        <RefreshCw size={15} /> Atualizar fila
      </button>}
    </div>
    <p className="muted">{room ? "Os pedidos prontos aparecem primeiro." : "Confirme os pedidos e sinalize quando estiverem prontos."}{local ? " A fila é local a este navegador." : " Atualização automática a cada 5 segundos."}</p>
    {visible.length ? <div className="service-queue">
      {visible.map((order) => <QueueCard key={order.id} order={order} room={room} />)}
    </div> : <div className="empty"><p>Nenhum pedido de mesa nesta fila.</p></div>}
  </div>;
}

function QueueCard({ order, room }: { order: Order; room: boolean }) {
  const { run, pending, error } = useMutation();
  const next = nextStatuses(order.status, order.fulfillment)[0];
  return <article className="panel stack queue-card">
    <div className="section-heading"><div><h2>Mesa {order.tableNumber}</h2>
      <p className="muted">{orderNumber(order.number)} · {dateTime(order.createdAt)}</p></div>
      <StatusBadge status={order.status} fulfillment="table" />
    </div>
    <ul className="compact-list">{order.items.map((item, index) => <li key={index}><div>
      <strong>{item.quantity} × {item.name}</strong><p>{item.variant}{item.notes && " · " + item.notes}</p>
    </div></li>)}</ul>
    {order.notes && <p className="demo-note">{order.notes}</p>}
    {next && (!room || next === "completed") && <button className="button" type="button" disabled={pending}
      onClick={() => run("admin/status", { id: order.id, status: next }, "Status atualizado.")}>
      {pending ? "Salvando…" : next === "completed" ? "Marcar como servido" : statusLabel(next, "table")}
    </button>}
    {error && <p className="error" role="alert">{error}</p>}
  </article>;
}
