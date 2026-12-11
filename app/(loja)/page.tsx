import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowRight, ArrowUpRight, Clock3, MapPin, MessageCircle, Milk, PackageCheck } from "lucide-react";
import { AdminAccess } from "@/components/admin/login";
import { ProductGrid } from "@/components/product-grid";
import { getSettings, products } from "@/lib/store";
import { whatsappLink } from "@/lib/model";

export default async function Home({ searchParams }: { searchParams: Promise<{ painel?: string }> }) {
  const [settings, catalog, params] = await Promise.all([getSettings(), products(), searchParams]);
  const featured = catalog.filter((product) => product.featured).slice(0, 3);
  return <>
    {params.painel === "1" && <AdminAccess demo={process.env.ENABLE_DEMO_ADMIN === "1"} />}
    <section className="hero" aria-labelledby="hero-title">
      <Image src="/images/mesa.webp" alt="" fill preload sizes="100vw" className="hero-photo" />
      <div className="hero-shade" />
      <div className="shell hero-content">
        <span className="eyebrow"><span className="tiny-line" /> Queijaria DalBello Jersey</span>
        <h1 id="hero-title">Queijos para<br />a sua <em>mesa.</em></h1>
        <p>Queijos, laticínios, doces e geleias. Conheça a seleção DalBello e escolha o que vai levar para casa.</p>
        <div className="hero-actions">
          <Link className="button gold" href="/catalogo">Explorar catálogo <ArrowRight size={19} /></Link>
          <a className="hero-link" href="#visite">Visite a queijaria <ArrowDown size={16} /></a>
        </div>
      </div>
      {settings.demo && <span className="hero-caption">Fotografia ilustrativa</span>}
    </section>

    <div className="benefits">
      <div className="shell benefits-inner">
        <span><Milk size={18} /> Queijos e laticínios</span>
        <span><PackageCheck size={18} /> {settings.fulfillment.includes("pickup") ? "Retirada na queijaria" : "Pedidos para entrega"}</span>
        {settings.whatsapp && <a href={whatsappLink(settings.whatsapp)} target="_blank" rel="noreferrer"><MessageCircle size={18} /> Atendimento pelo WhatsApp</a>}
      </div>
    </div>

    {featured.length > 0 && <section className="shell section" id="destaques">
      <div className="section-heading"><div><span className="eyebrow"><span className="tiny-line" /> Da nossa seleção</span><h2>Escolhas da DalBello</h2></div>
        <Link href="/catalogo" className="text-link">Ver catálogo completo <ArrowUpRight size={17} /></Link>
      </div>
      <ProductGrid products={featured} featured />
    </section>}

    <section className="story" id="a-queijaria">
      <div className="shell story-grid">
        <figure className="story-photo"><Image src="/images/leite.webp" alt="Leite e iogurte servidos sobre linho" fill sizes="(max-width: 760px) 100vw, 45vw" /></figure>
        <div className="story-copy"><span className="eyebrow"><span className="tiny-line" /> A queijaria</span>
          <h2>DalBello Jersey</h2>
          {settings.story && <p>{settings.story}</p>}
          <Link className="text-link" href="/catalogo">Conheça os produtos <ArrowUpRight size={17} /></Link>
        </div>
      </div>
    </section>

    <section className="shell section visit" id="visite">
      <div><span className="eyebrow"><span className="tiny-line" /> Visite a loja</span><h2>Encontre a DalBello</h2>
        <div className="visit-details">
          {settings.address && <p><MapPin size={19} /><span>{settings.address}</span></p>}
          {settings.hours && <p><Clock3 size={19} /><span>{settings.hours}</span></p>}
          {settings.whatsapp && <p><MessageCircle size={19} /><a href={whatsappLink(settings.whatsapp)} target="_blank" rel="noreferrer">{settings.phone || "WhatsApp"}</a></p>}
        </div>
        {settings.maps && <a className="button" href={settings.maps} target="_blank" rel="noreferrer">Abrir rota no Google Maps <ArrowUpRight size={18} /></a>}
      </div>
      <div className="visit-gallery">
        <figure><Image src="/images/frescal.webp" alt="Queijo fresco servido com ervas" fill sizes="35vw" /></figure>
        <figure><Image src="/images/geleia.webp" alt="Geleia e coalhada em potes de vidro" fill sizes="25vw" /></figure>
      </div>
    </section>
    <section className="final-call"><div className="shell"><h2>O que vai para a sua mesa?</h2><Link href="/catalogo" className="button gold">Montar pedido <ArrowRight size={18} /></Link></div></section>
  </>;
}
