"use client";

import { LockKeyhole, Menu, ShoppingBag, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import type { Settings } from "@/lib/model";
import { Brand, brandArtwork } from "./brand";
import { useCart } from "./cart";

const links = [["Início", "/"], ["Catálogo", "/catalogo"], ["A Queijaria", "/#a-queijaria"], ["Visite a loja", "/#visite"]];

export function StoreHeader({ settings, local = false }: { settings: Settings; local?: boolean }) {
  const cart = useCart();
  const pathname = usePathname();
  const [menu, setMenu] = useState(false);
  return <>
    {settings.demo && <div className="demo-strip"><span /> Ambiente de demonstração{local && " · Dados salvos neste navegador"}</div>}
    <header className="site-header" data-home-brand={pathname === "/" && brandArtwork(settings.logo, settings.name) ? "" : undefined}>
      <div className="shell header-inner">
        <Brand logo={settings.logo} name={settings.name} />
        <nav id="site-navigation" className={menu ? "main-nav open" : "main-nav"} aria-label="Navegação principal">
          {links.map(([label, href]) => <Link key={href} href={href} onClick={() => setMenu(false)}
            aria-current={pathname === href ? "page" : undefined}>{label}</Link>)}
          <Link className="mobile-order" href="/catalogo" onClick={() => setMenu(false)}>Fazer pedido</Link>
          <Link className="button outline small admin-entry" href="/admin" prefetch={false} onClick={() => setMenu(false)}>
            <LockKeyhole size={15} aria-hidden="true" /> Painel administrativo
          </Link>
        </nav>
        <div className="header-actions">
          <Link className="button gold small header-order" href="/catalogo">Fazer pedido</Link>
          <button className="cart-trigger icon-button" type="button" onClick={() => { setMenu(false); cart.setOpened(true); }} aria-label={`Carrinho, ${cart.count} itens`}>
            <ShoppingBag size={21} /><span>{cart.count}</span>
          </button>
          <button className="menu-toggle icon-button" type="button" aria-expanded={menu} aria-controls="site-navigation" aria-label={menu ? "Fechar menu" : "Abrir menu"} onClick={() => setMenu(!menu)}>
            {menu ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>
    </header>
  </>;
}
