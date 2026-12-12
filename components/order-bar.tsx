"use client";

import { ArrowRight, ShoppingBag } from "lucide-react";
import { money } from "@/lib/model";
import { useCart } from "./cart";

export function OrderBar() {
  const { count, subtotal, setOpened } = useCart();
  if (!count) return null;
  return <div className="order-bar">
    <button className="button" type="button" onClick={() => setOpened(true)}>
      <ShoppingBag size={18} /> <span>Revisar pedido <small>{count} {count === 1 ? "item" : "itens"}</small></span>
      <strong>{money(subtotal)}</strong> <ArrowRight size={17} />
    </button>
  </div>;
}
