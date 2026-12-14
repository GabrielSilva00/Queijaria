"use client";

import Link from "next/link";
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { createContext, useContext, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { cartKey, money, type CartLine, type Product } from "@/lib/model";
import { lineSchema, tableGuestNameSchema } from "@/lib/validation";
import { Dialog } from "./dialog";
import { messageOf, post } from "@/lib/client";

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

type TableCheckout = {
  number: number;
  accepting: boolean;
  onSent: (order: { token: string; number: string }) => void;
} & (
  { code: string } |
  { staff: { tableId: string; visitId: string | null; guestName: string; guestMode: "existing" | "new" } }
);

export function CartProvider({ products, children, storageKey = "dalbello-cart-v1", tableCheckout }: {
  products: Product[]; children: ReactNode; storageKey?: string; tableCheckout?: TableCheckout;
}) {
  const state = useCartState(products, storageKey);
  return <CartContext.Provider value={state}>
    {children}
    <p className={state.notice ? "toast" : "sr-only"} role="status">{state.notice}</p>
    <CartDrawer tableCheckout={tableCheckout} />
  </CartContext.Provider>;
}

export function Quantity({ value, change, label = "Quantidade" }: { value: number; change: (quantity: number) => void; label?: string }) {
  return <div className="quantity" aria-label={label} role="group">
    <button type="button" onClick={() => change(value - 1)} disabled={value <= 1} aria-label="Diminuir quantidade"><Minus size={15} /></button>
    <span aria-live="polite">{value}</span>
    <button type="button" onClick={() => change(value + 1)} disabled={value >= 99} aria-label="Aumentar quantidade"><Plus size={15} /></button>
  </div>;
}

function CartDrawer({ tableCheckout }: { tableCheckout?: TableCheckout }) {
  const cart = useCart();
  const [sendingTableOrder, setSendingTableOrder] = useState(false);
  return <Dialog title={tableCheckout ? "Revisar pedido · Mesa " + tableCheckout.number : "Seu carrinho"} open={cart.opened} onClose={() => { if (!sendingTableOrder) cart.setOpened(false); }} dismissible={!sendingTableOrder} className="cart-drawer">
    {!cart.count ? <div className="empty"><ShoppingBag size={28} /><p>Seu carrinho está vazio.</p>
      {tableCheckout
        ? <button className="button" type="button" onClick={() => cart.setOpened(false)}>Voltar ao cardápio</button>
        : <Link className="button" href="/catalogo" onClick={() => cart.setOpened(false)}>Ver catálogo</Link>}</div>
      : <>
        <fieldset disabled={sendingTableOrder}><legend className="sr-only">Itens do pedido</legend><ul className="cart-lines">{cart.entries.map(({ line, product, variant }) => <li key={cartKey(line)}>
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
        </li>)}</ul></fieldset>
        <div className="summary-total"><span>{tableCheckout ? "Total do pedido" : "Subtotal"}</span><strong>{money(cart.subtotal)}</strong></div>
        <p className="muted">{tableCheckout ? "Pagamento no local." : "Taxa de entrega e total calculados na finalização."}</p>
        {cart.unavailable ? <p className="error" role="alert">Remova ou substitua os itens indisponíveis.</p>
          : tableCheckout ? <TableOrderSubmit checkout={tableCheckout} onPending={setSendingTableOrder} />
            : <Link className="button full" href="/checkout" onClick={() => cart.setOpened(false)}>Finalizar pedido <ArrowRight size={17} /></Link>}
      </>}
  </Dialog>;
}

function TableOrderSubmit({ checkout, onPending }: { checkout: TableCheckout; onPending: (pending: boolean) => void }) {
  const cart = useCart();
  const requestKey = useRef("");
  const sending = useRef(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const staff = "staff" in checkout ? checkout.staff : undefined;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending.current) return;
    const form = new FormData(event.currentTarget);
    const notes = String(form.get("notes") ?? "");
    const guest = tableGuestNameSchema.safeParse(staff?.guestName ?? form.get("guestName"));
    if (!guest.success) {
      setError("Informe o nome do cliente.");
      return;
    }
    requestKey.current ||= crypto.randomUUID();
    sending.current = true;
    setPending(true);
    onPending(true);
    setError("");
    try {
      const order = await post<{ token: string; number: string }>(staff ? "admin/table-orders" : "table-orders", {
        ...("code" in checkout ? { code: checkout.code } : checkout.staff), guestName: guest.data,
        requestKey: requestKey.current, lines: cart.lines, notes, quote: { subtotal: cart.subtotal, fee: 0 },
      });
      cart.clear();
      cart.setOpened(false);
      checkout.onSent(order);
    } catch (error) {
      setError(messageOf(error));
    } finally {
      sending.current = false;
      setPending(false);
      onPending(false);
    }
  }

  return <form className="stack" onSubmit={submit}>
    {staff
      ? <p>Cliente: <strong>{staff.guestName.trim() || "Selecione ou informe o nome no cardápio."}</strong></p>
      : <label className="field">Seu nome
        <input name="guestName" autoComplete="given-name" required minLength={2} maxLength={100} disabled={pending} />
      </label>}
    <label className="field">Observações do pedido <small>opcional</small><textarea name="notes" rows={2} maxLength={500} disabled={pending} /></label>
    {error && <p className="error" role="alert">{error}</p>}
    <button className="button full" type="submit" disabled={!checkout.accepting || pending || (staff && !tableGuestNameSchema.safeParse(staff.guestName).success)}>
      {pending ? "Enviando…" : "Enviar para a bancada"} <ArrowRight size={17} />
    </button>
  </form>;
}
