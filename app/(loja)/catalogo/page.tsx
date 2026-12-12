import Image from "next/image";
import { DemoCatalog } from "@/components/demo-shop";
import { usesDemoJson } from "@/lib/storage-mode";
import { OrderBar } from "@/components/order-bar";
import { Catalog } from "@/components/catalog";
import { categories, getSettings, products } from "@/lib/store";

export const metadata = { title: "Catálogo" };

export default async function CatalogPage() {
  const demo = usesDemoJson();
  const data = demo ? null : await Promise.all([categories(), products(), getSettings()]);
  return <>
    <section className="page-heading catalog-banner" aria-labelledby="catalog-title">
      <Image src="/images/catalogo.webp" alt="" fill sizes="100vw" preload className="catalog-banner-image" />
      <div className="shell">
        <span className="eyebrow"><span className="tiny-line" /> Queijaria DalBello</span>
        <h1 id="catalog-title">Catálogo</h1>
        <p>Explore os produtos e escolha os itens do seu pedido.</p>
        {(demo || data?.[2].demo) && <p className="demo-note">Preços, fotos e disponibilidade de demonstração.</p>}
      </div>
    </section>
    <section className="shell section catalog-section">{data ? <Catalog categories={data[0]} products={data[1]} /> : <DemoCatalog />}</section>
    <OrderBar />
  </>;
}
