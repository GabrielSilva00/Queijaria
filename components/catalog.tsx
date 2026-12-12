"use client";

import { Search } from "lucide-react";
import { useState } from "react";
import type { Category, Product } from "@/lib/model";
import { ProductGrid } from "./product-grid";

const normalize = (text: string) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export function Catalog({ products, categories }: { products: Product[]; categories: Category[] }) {
  const [category, setCategory] = useState("");
  const [query, setQuery] = useState("");
  const keywords = normalize(query.trim()).split(/\s+/);
  const filtered = products.filter((product) => {
    const text = normalize([product.name, product.description, product.category].join(" "));
    return (!category || product.categoryId === category) && keywords.every((word) => text.includes(word));
  });

  return <>
    <div className="catalog-tools menu-tools">
      <div className="category-filters" aria-label="Filtrar por categoria">
        <button type="button" aria-pressed={!category} onClick={() => setCategory("")}>Todos</button>
        {categories.map((item) => <button type="button" key={item.id} aria-pressed={item.id === category} onClick={() => setCategory(item.id)}>{item.name}</button>)}
      </div>
      <label className="search"><Search size={18} /><span className="sr-only">Buscar no catálogo</span>
        <input type="search" placeholder="Buscar produtos" value={query} onChange={(event) => setQuery(event.target.value)} /></label>
    </div>
    <p className="muted catalog-count" aria-live="polite">{filtered.length} {filtered.length === 1 ? "produto" : "produtos"}</p>
    {filtered.length ? <ProductGrid products={filtered} compact /> : <div className="empty"><p>Nenhum produto encontrado.</p>
      <button type="button" className="button outline" onClick={() => { setCategory(""); setQuery(""); }}>Limpar filtros</button></div>}
  </>;
}
