"use client";

import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { money, type Category, type Product, type Variant } from "@/lib/model";
import { Dialog } from "../dialog";
import { ProductPhoto } from "../product-photo";
import { parsePrice, useMutation } from "./mutation";

type ProductEdit = Product | "new" | null;
type CategoryEdit = Category | "new" | null;

export function Inventory({ products, categories }: { products: Product[]; categories: Category[] }) {
  const [edit, setEdit] = useState<ProductEdit>(null);
  return <div className="stack">
    <div className="section-heading"><p>{products.length} produtos cadastrados</p><button type="button" className="button" onClick={() => setEdit("new")} disabled={!categories.length}><Plus size={17} /> Novo produto</button></div>
    {!categories.length && <p className="demo-note">Cadastre uma categoria para criar produtos.</p>}
    {products.length ? <div className="table-wrap"><table><thead><tr><th>Produto</th><th>Categoria</th><th>Preço inicial</th><th>Visibilidade</th><th>Disponibilidade</th><th>Ação</th></tr></thead>
      <tbody>{products.map((product) => <tr key={product.id}>
        <td><div className="inventory-product"><ProductPhoto src={product.image} name="" sizes="44px" /><div><strong>{product.name}</strong>{product.demo && <span className="table-sub">Demonstração</span>}</div></div></td>
        <td>{product.category}</td><td>{money(Math.min(...product.variants.map((item) => item.price)))}</td>
        <td>{product.active ? "Ativo" : "Oculto"}</td><td>{product.available ? "Disponível" : "Indisponível"}</td>
        <td><button type="button" className="text-link" onClick={() => setEdit(product)} aria-label={"Editar " + product.name}><Pencil size={15} /> Editar</button></td>
      </tr>)}</tbody></table></div> : <p className="empty">Nenhum produto cadastrado.</p>}
    <Dialog title={edit === "new" ? "Novo produto" : "Editar produto"} open={Boolean(edit)} onClose={() => setEdit(null)}>
      {edit && <ProductForm key={edit === "new" ? "new" : edit.id} product={edit === "new" ? undefined : edit} categories={categories} done={() => setEdit(null)} />}
    </Dialog>
  </div>;
}

function ProductForm({ product, categories, done }: { product?: Product; categories: Category[]; done: () => void }) {
  const { error, pending, run } = useMutation();
  const [localError, setLocalError] = useState("");
  const [variants, setVariants] = useState<Variant[]>(() => product?.variants ?? [{ id: "", label: "", price: 0 }]);
  const [confirmDelete, setConfirmDelete] = useState(false);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const options = variants.map((variant, index) => ({
      id: variant.id || crypto.randomUUID(), label: data.get("label-" + index), price: parsePrice(data.get("price-" + index)),
    }));
    if (options.some((variant) => !Number.isFinite(variant.price))) {
      setLocalError("Informe um preço válido em cada variação.");
      return;
    }
    setLocalError("");
    void run("admin/products", {
      id: product?.id, name: data.get("name"), description: data.get("description"), categoryId: data.get("category"),
      image: data.get("image"), active: data.has("active"), available: data.has("available"),
      featured: data.has("featured"), demo: data.has("demo"), variants: options,
    }, "Produto salvo.", done);
  }

  return <form className="stack" onSubmit={submit}>
    <label className="field">Nome<input name="name" defaultValue={product?.name} required maxLength={100} /></label>
    <label className="field">Categoria<select name="category" defaultValue={product?.categoryId} required>
      {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
    </select></label>
    <label className="field">Descrição<textarea name="description" defaultValue={product?.description} rows={3} required maxLength={600} /></label>
    <label className="field">Imagem <small>opcional</small><input name="image" defaultValue={product?.image} maxLength={500} placeholder="URL do Cloudinary ou Supabase Storage" /></label>
    <fieldset className="flag-options"><legend>Exibição</legend>
      <label><input type="checkbox" name="active" defaultChecked={product?.active ?? true} /> Mostrar no catálogo</label>
      <label><input type="checkbox" name="available" defaultChecked={product?.available ?? true} /> Disponível para pedidos</label>
      <label><input type="checkbox" name="featured" defaultChecked={product?.featured} /> Destaque na página inicial</label>
      <label><input type="checkbox" name="demo" defaultChecked={product?.demo} /> Produto demonstrativo</label>
    </fieldset>
    <fieldset className="stack"><legend>Pesos, opções e preços</legend>
      {variants.map((variant, index) => <div className="variant-row" key={variant.id || "initial"}>
        <label className="field">Variação<input name={"label-" + index} defaultValue={variant.label} required maxLength={80} placeholder="250 g" /></label>
        <label className="field">Preço (R$)<input name={"price-" + index} inputMode="decimal" defaultValue={variant.price ? (variant.price / 100).toFixed(2) : ""} required placeholder="15,90" /></label>
        <button type="button" className="icon-button" disabled={variants.length < 2} onClick={() => setVariants(variants.filter((_, position) => index !== position))} aria-label={"Remover variação " + (index + 1)}><Trash2 size={17} /></button>
      </div>)}
      <button type="button" className="text-link" disabled={variants.length >= 20} onClick={() => setVariants([...variants, { id: crypto.randomUUID(), label: "", price: 0 }])}><Plus size={16} /> Adicionar variação</button>
    </fieldset>
    {(localError || error) && <p role="alert" className="error">{localError || error}</p>}
    <div className="form-actions">
      <button type="submit" className="button" disabled={pending}>{pending ? "Salvando…" : "Salvar produto"}</button>
      {product && <button type="button" className="button danger-outline" disabled={pending} onClick={() => confirmDelete
        ? run("admin/products/delete", { id: product.id }, "Produto excluído.", done) : setConfirmDelete(true)}>
        {confirmDelete ? "Confirmar exclusão" : "Excluir"}
      </button>}
    </div>
  </form>;
}

export function CategoriesEditor({ categories, products }: { categories: Category[]; products: Product[] }) {
  const [edit, setEdit] = useState<CategoryEdit>(null);
  return <div className="stack">
    <div className="section-heading"><p>{categories.length} categorias cadastradas</p>
      <button type="button" className="button" onClick={() => setEdit("new")}><Plus size={17} /> Nova categoria</button></div>
    {categories.length ? <div className="table-wrap"><table><thead><tr><th>Categoria</th><th>Produtos</th><th>Ação</th></tr></thead><tbody>
      {categories.map((category) => <tr key={category.id}><td>{category.name}</td><td>{products.filter((item) => item.categoryId === category.id).length}</td>
        <td><button type="button" className="text-link" onClick={() => setEdit(category)} aria-label={"Editar " + category.name}><Pencil size={15} /> Editar</button></td></tr>)}
    </tbody></table></div> : <p className="empty">Nenhuma categoria cadastrada.</p>}
    <Dialog open={Boolean(edit)} title={edit === "new" ? "Nova categoria" : "Editar categoria"} onClose={() => setEdit(null)}>
      {edit && <CategoryForm category={edit === "new" ? undefined : edit} done={() => setEdit(null)} />}
    </Dialog>
  </div>;
}

function CategoryForm({ category, done }: { category?: Category; done: () => void }) {
  const { pending, error, run } = useMutation();
  const [confirmDelete, setConfirmDelete] = useState(false);
  return <form className="stack" onSubmit={(event) => {
    event.preventDefault();
    void run("admin/categories", { id: category?.id, name: new FormData(event.currentTarget).get("name") }, "Categoria salva.", done);
  }}>
    <label className="field">Nome<input name="name" defaultValue={category?.name} required maxLength={60} /></label>
    {error && <p role="alert" className="error">{error}</p>}
    <div className="form-actions">
      <button type="submit" className="button" disabled={pending}>{pending ? "Salvando…" : "Salvar categoria"}</button>
      {category && <button type="button" className="button danger-outline" disabled={pending} onClick={() => confirmDelete
        ? run("admin/categories/delete", { id: category.id }, "Categoria excluída.", done) : setConfirmDelete(true)}>
        {confirmDelete ? "Confirmar exclusão" : "Excluir"}
      </button>}
    </div>
  </form>;
}
