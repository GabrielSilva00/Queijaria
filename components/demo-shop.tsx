"use client";

import { useMemo, type ReactNode } from "react";
import Link from "next/link";
import { useDemoState } from "@/lib/demo-storage";
import { CartProvider } from "./cart";
import { Catalog } from "./catalog";
import { Checkout } from "./checkout";
import { HomeContent } from "./home-content";
import { StoreFooter } from "./store-footer";
import { StoreHeader } from "./store-header";
import { TrackingContent } from "./tracking-content";

export function DemoShop({ children }: { children: ReactNode }) {
  const { settings, products } = useDemoState();
  const active = useMemo(() => products.filter((product) => product.active), [products]);
  return <CartProvider products={active} storageKey="dalbello-demo-cart-v1">
    <StoreHeader settings={settings} local />
    <main id="conteudo">{children}</main>
    <StoreFooter settings={settings} />
  </CartProvider>;
}

export function DemoHome() {
  const { settings, products } = useDemoState();
  return <HomeContent settings={settings} products={products} />;
}

export function DemoCatalog() {
  const { categories, products } = useDemoState();
  return <Catalog categories={categories} products={products.filter((product) => product.active)} />;
}

export function DemoCheckout() {
  const { settings } = useDemoState();
  return <Checkout settings={settings} />;
}

export function DemoTracking({ token }: { token: string }) {
  const { settings, orders, tokens } = useDemoState();
  const order = orders.find((item) => item.id === tokens[token]);
  return order ? <TrackingContent order={order} settings={settings} local /> : <section className="shell section stack">
    <h1>Pedido neste navegador</h1>
    <p>Os pedidos de demonstração só podem ser abertos no navegador em que foram feitos.</p>
    <Link className="button" href="/catalogo">Voltar ao catálogo</Link>
  </section>;
}
