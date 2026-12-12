"use client";

import { Plus } from "lucide-react";
import { useState, type FormEvent } from "react";
import type { Product } from "@/lib/model";
import { money } from "@/lib/model";
import { useCart, Quantity } from "./cart";
import { Dialog } from "./dialog";
import { ProductPhoto } from "./product-photo";

export function ProductGrid({ products, featured = false, compact = false }: { products: Product[]; featured?: boolean; compact?: boolean }) {
  const cart = useCart();
  const [selected, setSelected] = useState<Product | null>(null);
  return <>
    <div className={featured ? "product-grid featured-grid" : compact ? "menu-list" : "product-grid"}>
      {products.map((product) => {
        const first = product.variants[0];
        const lowest = Math.min(...product.variants.map((variant) => variant.price));
        return <article className="product-card" key={product.id}>
          <button type="button" className="product-image-button" onClick={() => setSelected(product)} aria-label={"Ver " + product.name}>
            <ProductPhoto src={product.image} name={product.name} sizes={compact ? "136px" : undefined} />
            {!product.available && <span className="photo-tag">Indisponível</span>}
          </button>
          <div className="product-info">
            <p className="product-category">{product.category}{product.variants.length === 1 && " · " + first.label}</p>
            <h3><button type="button" onClick={() => setSelected(product)}>{product.name}</button></h3>
            <p>{product.description}</p>
            <div className="product-price"><strong>{product.variants.length > 1 && <small>A partir de </small>}{money(lowest)}</strong>
              <button type="button" className="add-product" disabled={!product.available}
                onClick={() => compact && product.variants.length === 1
                  ? cart.add({ productId: product.id, variantId: first.id, quantity: 1, notes: "" }, product.name)
                  : setSelected(product)}
                aria-label={(compact && product.variants.length === 1 ? "Adicionar " : "Configurar ") + product.name}><Plus size={19} /></button>
            </div>
          </div>
        </article>;
      })}
    </div>
    <Dialog open={Boolean(selected)} onClose={() => setSelected(null)} title="Detalhes do produto">
      {selected && <ProductDetails key={selected.id} product={selected} done={() => setSelected(null)} />}
    </Dialog>
  </>;
}

function ProductDetails({ product, done }: { product: Product; done: () => void }) {
  const cart = useCart();
  const [variantId, setVariantId] = useState(product.variants[0].id);
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState("");
  const variant = product.variants.find((option) => option.id === variantId) ?? product.variants[0];

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!product.available) return;
    cart.add({ productId: product.id, variantId: variant.id, quantity, notes: notes.trim() }, product.name);
    done();
  }

  return <form className="product-detail stack" onSubmit={submit}>
    <ProductPhoto src={product.image} name={product.name} sizes="540px" />
    <div><h2>{product.name}</h2><p>{product.description}</p>{product.demo && <p className="muted">Preço, imagem e opções ilustrativos.</p>}</div>
    <label className="field">Peso ou opção<select value={variantId} onChange={(event) => setVariantId(event.target.value)}>
      {product.variants.map((item) => <option key={item.id} value={item.id}>{item.label} · {money(item.price)}</option>)}
    </select></label>
    <div className="cart-line-title"><span>Quantidade</span><Quantity value={quantity} change={setQuantity} /></div>
    <label className="field">Observações do item <small>opcional</small><textarea value={notes} maxLength={200} onChange={(event) => setNotes(event.target.value)} rows={2} /></label>
    <button type="submit" className="button full" disabled={!product.available}>
      {product.available ? "Adicionar · " + money(variant.price * quantity) : "Produto indisponível"}
    </button>
  </form>;
}
