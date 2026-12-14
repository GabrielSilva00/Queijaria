"use client";

import Link from "next/link";
import { CheckCircle2, CircleArrowRight, ShoppingBag, Tablet } from "lucide-react";
import { useEffect, useState, useSyncExternalStore } from "react";
import { orderNumber, resolveTable, type Category, type Product, type Settings, type TableAccess } from "@/lib/model";
import { useDemoState } from "@/lib/demo-storage";
import { Brand } from "./brand";
import { CartProvider, useCart } from "./cart";
import { Catalog } from "./catalog";
import { OrderBar } from "./order-bar";

const tabletKey = "dalbello-tablet-code";
const subscribeToHydration = () => () => {};

export function DemoTableMenu({ code }: { code: string }) {
  const { settings, products, categories, tables } = useDemoState();
  const table = resolveTable(tables, code.toLowerCase());
  const hydrated = useSyncExternalStore(subscribeToHydration, () => true, () => false);
  if (!table && !hydrated) return <main id="conteudo" className="shell section"><p role="status">Abrindo cardápio da mesa…</p></main>;
  return table ? <TableMenu table={table} settings={settings} products={products} categories={categories} local /> : <TableUnavailable />;
}

export function TableUnavailable() {
  return <main id="conteudo" className="shell section stack"><Brand /><h1>Mesa indisponível</h1>
    <p>Confira o QR Code na mesa ou peça um novo acesso à equipe.</p><Link className="button outline" href="/catalogo">Ver catálogo da loja</Link>
  </main>;
}

export function TableMenu({ table, settings, products, categories, local = false }: {
  table: TableAccess; settings: Settings; products: Product[]; categories: Category[]; local?: boolean;
}) {
  const [sent, setSent] = useState<{ token: string; number: string } | null>(null);
  const available = products.filter((product) => product.active);
  useEffect(() => {
    if (!table.tablet) return;
    try { localStorage.setItem(tabletKey, table.code); } catch { /* Tablet links can still be opened directly. */ }
  }, [table.code, table.tablet]);

  return <CartProvider key={table.tableId} products={available} storageKey={`dalbello-table-${table.tableId}`}
    tableCheckout={{ number: table.number, code: table.code, accepting: settings.accepting, onSent: setSent }}>
    <header className="site-header"><div className="shell table-header">
      <Brand logo={settings.logo} name={settings.name} />
      <span className="table-pill">{table.tablet && <Tablet size={16} aria-hidden="true" />} Mesa {table.number}</span>
      <TableCartButton />
    </div></header>
    <main id="conteudo" className="shell table-menu">
      {sent ? <section className="panel stack table-confirmation" aria-live="polite">
        <CheckCircle2 size={34} aria-hidden="true" />
        <h1>Pedido {orderNumber(sent.number)} enviado</h1>
        <p>O pedido da mesa {table.number} foi registrado. O pagamento é feito no local.</p>
        <div className="form-actions">
          <Link className="button" href={"/acompanhar/" + sent.token}>Acompanhar pedido <CircleArrowRight size={17} /></Link>
          <button className="button outline" type="button" onClick={() => setSent(null)}>Fazer outro pedido</button>
        </div>
      </section> : <>
        <div className="table-menu-heading stack">
          <h1>Cardápio da mesa</h1>
          <p>Escolha os itens do seu pedido e pague no local.</p>
          {local && <p className="demo-note">Demonstração. O pedido aparece no painel deste navegador.</p>}
          {!settings.accepting && <p role="status" className="error">{settings.message || "Os pedidos estão indisponíveis no momento."}</p>}
        </div>
        <Catalog categories={categories} products={available} />
        <OrderBar />
      </>}
    </main>
  </CartProvider>;
}

function TableCartButton() {
  const cart = useCart();
  return <button className="cart-trigger icon-button" type="button" onClick={() => cart.setOpened(true)} aria-label={`Carrinho, ${cart.count} itens`}>
    <ShoppingBag size={21} /><span>{cart.count}</span>
  </button>;
}

export function TabletHome() {
  const [checking, setChecking] = useState(true);
  useEffect(() => {
    try {
      const code = localStorage.getItem(tabletKey);
      if (code && /^[0-9a-f-]{36}$/i.test(code)) {
        window.location.replace("/mesa/" + code);
        return;
      }
    } catch { /* Show the pairing instruction. */ }
    setChecking(false);
  }, []);
  return <main id="conteudo" className="shell section stack"><Brand /><h1>Tablet da mesa</h1>
    <p role="status">{checking ? "Procurando a mesa vinculada…" : "Abra neste tablet o link de vinculação gerado no painel de mesas."}</p>
  </main>;
}
