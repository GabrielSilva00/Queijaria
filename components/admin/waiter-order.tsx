"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Plus } from "lucide-react";
import { useState, type FormEvent } from "react";
import { orderNumber, type Category, type Product, type Settings, type TableOverview } from "@/lib/model";
import { CartProvider } from "../cart";
import { Catalog } from "../catalog";
import { Dialog } from "../dialog";
import { OrderBar } from "../order-bar";

const queue = "/admin?tab=salao";

export function StartWaiterOrder({ tables }: { tables: TableOverview[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const active = tables.filter((table) => table.active);

  function selectTable(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const id = new FormData(event.currentTarget).get("table");
    if (!active.some((table) => table.id === id)) return;
    router.push(queue + "&mesa=" + id);
    setOpen(false);
  }

  return <>
    <button className="button" type="button" onClick={() => setOpen(true)}><Plus size={17} /> Iniciar pedido</button>
    <Dialog open={open} onClose={() => setOpen(false)} title="Iniciar pedido">
      {active.length ? <form className="stack" onSubmit={selectTable}>
        <label className="field">Mesa atendida
          <select name="table" defaultValue="" required>
            <option value="" disabled>Selecione uma mesa</option>
            {active.map((table) => <option key={table.id} value={table.id}>
              Mesa {table.number} · {table.visitId ? "Ocupada" : "Livre"}
            </option>)}
          </select>
        </label>
        <button className="button" type="submit">Continuar</button>
      </form> : <div className="stack">
        <p>Nenhuma mesa ativa.</p>
        <Link className="text-link" href="/admin?tab=mesas">Gerenciar mesas</Link>
      </div>}
    </Dialog>
  </>;
}

type GuestSelection = { visitId: string | null; choice: string; name: string };

export function WaiterOrder({ table, categories, products, settings, local }: {
  table: TableOverview; categories: Category[]; products: Product[]; settings: Settings; local: boolean;
}) {
  const router = useRouter();
  const [selection, setSelection] = useState<GuestSelection>();
  const [sent, setSent] = useState<{ number: string }>();
  const visitId = table.visitId ?? null;
  const current = selection?.visitId === visitId ? selection : { visitId, choice: table.guestNames.length ? "" : "new", name: "" };
  const guestMode = current.choice === "new" ? "new" : "existing";
  const guestName = guestMode === "new" ? current.name : current.choice.replace(/^existing:/, "");
  const available = products.filter((product) => product.active);

  function confirmOrder(order: { number: string }) {
    setSent(order);
    if (!local) router.refresh();
  }

  return <div className="stack">
    <Link className="text-link" href={queue}><ArrowLeft size={16} /> Voltar à fila</Link>
    <h2>Pedido da mesa {table.number}</h2>
    <CartProvider products={available} storageKey={"dalbello-waiter-table-" + table.id}
      tableCheckout={{ number: table.number, accepting: settings.accepting, onSent: confirmOrder,
        staff: { tableId: table.id, visitId, guestName, guestMode } }}>
      {sent ? <div className="panel stack" role="status">
        <strong>Pedido {orderNumber(sent.number)} enviado para a bancada.</strong>
        <button className="button outline" type="button" onClick={() => { setSelection(undefined); setSent(undefined); }}>Fazer outro pedido</button>
      </div> : <>
        <div className="panel stack">
          {table.guestNames.length > 0 && <label className="field">Cliente da mesa
            <select value={current.choice} onChange={(event) => setSelection({ ...current, choice: event.target.value })}>
              <option value="">Selecione um nome</option>
              {table.guestNames.map((name) => <option key={name} value={"existing:" + name}>{name}</option>)}
              <option value="new">Adicionar nome</option>
            </select>
          </label>}
          {guestMode === "new" && <label className="field">Nome do cliente
            <input value={current.name} maxLength={100} onChange={(event) => setSelection({ ...current, name: event.target.value })} />
          </label>}
        </div>
        {!settings.accepting && <p className="error">{settings.message || "Os pedidos estão indisponíveis no momento."}</p>}
        <Catalog categories={categories} products={available} />
        <OrderBar />
      </>}
    </CartProvider>
  </div>;
}
