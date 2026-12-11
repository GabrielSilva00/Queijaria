"use client";

import Link from "next/link";
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { cartKey, money, type CartLine, type Product } from "@/lib/model";
import { lineSchema } from "@/lib/validation";
import { Dialog } from "./dialog";

function useCartState(products: Product[], storageKey: string) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [opened, setOpened] = useState(false);
  const [notice, setNotice] = useState("");
  useEffect(() => {
    try {
      const stored = JSON.parse(localStorage.getItem(storageKey) || "[]");
      const parsed = lineSchema.array().max(40).safeParse(stored);
      if (parsed.success) setLines(parsed.data);
    } catch { /* Storage can be disabled by the browser. */ }
    setLoaded(true);
  }, [storageKey]);
  useEffect(() => {
    if (!loaded) return;
    try { localStorage.setItem(storageKey, JSON.stringify(lines)); } catch { /* Keep the in-memory cart. */ }
  }, [lines, loaded, storageKey]);
  useEffect(() => {
    if (!notice) return;
    const timeout = setTimeout(() => setNotice(""), 2800);
    return () => clearTimeout(timeout);
  }, [notice]);

  const entries = useMemo(() => {
    const index = new Map(products.map((product) => [product.id, product]));
    return lines.map((line) => {
      const product = index.get(line.productId);
      return { line, product, variant: product?.variants.find((variant) => variant.id === line.variantId) };
    });
  }, [products, lines]);
  const count = lines.reduce((sum, line) => sum + line.quantity, 0);
  const subtotal = entries.reduce((sum, { line, variant }) => sum + line.quantity * (variant?.price ?? 0), 0);
  const unavailable = entries.some(({ product, variant }) => !product?.available || !variant);

  function add(line: CartLine, name: string) {
    if (lines.length >= 40 && !lines.some((entry) => cartKey(entry) === cartKey(line))) {
      setNotice("O carrinho atingiu o limite de 40 itens diferentes.");
      return;
    }
    setLines((prior) => mergeLine(prior, line));
    setNotice(name + " adicionado ao carrinho.");
  }

  function change(current: CartLine, updated: CartLine | null) {
    setLines((prior) => {
      const remaining = prior.filter((line) => cartKey(line) !== cartKey(current));
      return updated && updated.quantity > 0 ? mergeLine(remaining, updated) : remaining;
    });
  }

  return { lines, loaded, entries, count, subtotal, unavailable, opened, setOpened, notice, add, change, clear: () => setLines([]) };
}

function mergeLine(lines: CartLine[], incoming: CartLine) {
  const match = lines.find((line) => cartKey(line) === cartKey(incoming));
  if (!match) return [...lines, incoming];
  return lines.map((line) => cartKey(line) === cartKey(incoming)
    ? { ...line, quantity: Math.min(99, line.quantity + incoming.quantity) } : line);
}

const CartContext = createContext<ReturnType<typeof useCartState> | null>(null);

export function useCart() {
  const value = useContext(CartContext);
  if (!value) throw new Error("Carrinho indisponível.");
  return value;
}

export function CartProvider({ products, children, storageKey = "dalbello-cart-v1" }: {
  products: Product[]; children: ReactNode; storageKey?: string;
}) {
  const state = useCartState(products, storageKey);
  return <CartContext.Provider value={state}>
    {children}
    <p className={state.notice ? "toast" : "sr-only"} role="status">{state.notice}</p>
    <CartDrawer />
  </CartContext.Provider>;
}

export function Quantity({ value, change, label = "Quantidade" }: { value: number; change: (quantity: number) => void; label?: string }) {
  return <div className="quantity" aria-label={label} role="group">
    <button type="button" onClick={() => change(value - 1)} disabled={value <= 1} aria-label="Diminuir quantidade"><Minus size={15} /></button>
    <span aria-live="polite">{value}</span>
    <button type="button" onClick={() => change(value + 1)} disabled={value >= 99} aria-label="Aumentar quantidade"><Plus size={15} /></button>
  </div>;
}

function CartDrawer() {
  const cart = useCart();
  return <Dialog title="Seu carrinho" open={cart.opened} onClose={() => cart.setOpened(false)} className="cart-drawer">
    {!cart.count ? <div className="empty"><ShoppingBag size={28} /><p>Seu carrinho está vazio.</p>
      <Link className="button" href="/catalogo" onClick={() => cart.setOpened(false)}>Ver catálogo</Link></div>
      : <>
        <ul className="cart-lines">{cart.entries.map(({ line, product, variant }) => <li key={cartKey(line)}>
          <div className="cart-line-title"><strong>{product?.name ?? "Produto indisponível"}</strong>
            <button type="button" className="icon-button" onClick={() => cart.change(line, null)} aria-label={"Remover " + (product?.name ?? "produto")}><Trash2 size={17} /></button></div>
          {product && <label className="field compact">Variação
            <select value={variant?.id ?? ""} onChange={(event) => cart.change(line, { ...line, variantId: event.target.value })}>
              {!variant && <option value="" disabled>Selecione uma variação</option>}
              {product.variants.map((item) => <option key={item.id} value={item.id}>{item.label} · {money(item.price)}</option>)}
            </select></label>}
          {line.notes && <p className="muted">{line.notes}</p>}
          <div className="cart-line-title"><Quantity value={line.quantity} change={(quantity) => cart.change(line, { ...line, quantity })} />
            {variant && <strong>{money(variant.price * line.quantity)}</strong>}</div>
        </li>)}</ul>
        <div className="summary-total"><span>Subtotal</span><strong>{money(cart.subtotal)}</strong></div>
        <p className="muted">Taxa de entrega e total calculados na finalização.</p>
        {cart.unavailable ? <p className="error" role="alert">Remova ou substitua os itens indisponíveis.</p>
          : <Link className="button full" href="/checkout" onClick={() => cart.setOpened(false)}>Finalizar pedido <ArrowRight size={17} /></Link>}
      </>}
  </Dialog>;
}
