import { Catalog } from "@/components/catalog";
import { categories, getSettings, products } from "@/lib/store";

export const metadata = { title: "Catálogo" };

export default async function CatalogPage() {
  const [groups, listings, settings] = await Promise.all([categories(), products(), getSettings()]);
  return <>
    <div className="page-heading"><div className="shell"><span className="eyebrow"><span className="tiny-line" /> Queijaria DalBello</span>
      <h1>Catálogo</h1><p>Explore os produtos e escolha os itens do seu pedido.</p>
      {settings.demo && <p className="demo-note">Preços, fotos e disponibilidade de demonstração.</p>}
    </div></div>
    <section className="shell section catalog-section"><Catalog categories={groups} products={listings} /></section>
  </>;
}
