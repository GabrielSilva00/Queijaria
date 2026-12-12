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
    <div className="page-heading">
      <div className="shell catalog-heading">
        <div>
          <span className="eyebrow"><span className="tiny-line" /> Queijaria DalBello</span>
          <h1>Catálogo</h1>
          <p>Explore os produtos e escolha os itens do seu pedido.</p>
          {(demo || data?.[2].demo) && <p className="demo-note">Preços, fotos e disponibilidade de demonstração.</p>}
        </div>
        <figure className="catalog-heading-image">
          <Image src="/images/catalogo.webp" alt="Seleção ilustrativa de queijos com geleia em uma travessa verde"
            fill sizes="(max-width: 760px) calc(100vw - 36px), (max-width: 1360px) 46vw, 600px" preload />
        </figure>
      </div>
    </div>
    <section className="shell section catalog-section">{data ? <Catalog categories={data[0]} products={data[1]} /> : <DemoCatalog />}</section>
    <OrderBar />
  </>;
}
