import Link from "next/link";
import type { Settings } from "@/lib/model";
import { whatsappLink } from "@/lib/model";
import { Brand } from "./brand";

export function StoreFooter({ settings }: { settings: Settings }) {
  return <footer className="site-footer">
    <div className="shell footer-grid">
      <div><Brand name={settings.name} logo={settings.logo} /><p>Queijos, laticínios e doces.</p></div>
      <div><strong>Explore</strong><Link href="/catalogo">Catálogo</Link><Link href="/#a-queijaria">A Queijaria</Link><Link href="/#visite">Visite a loja</Link></div>
      <div><strong>Contato</strong>
        {settings.whatsapp && <a href={whatsappLink(settings.whatsapp)} target="_blank" rel="noreferrer">WhatsApp</a>}
        {settings.instagram && <a href={settings.instagram} target="_blank" rel="noreferrer">Instagram</a>}
        {settings.phone && <span>{settings.phone}</span>}
        {settings.address && <span>{settings.address}</span>}
      </div>
    </div>
    <div className="shell footer-bottom"><span>© {new Date().getFullYear()} {settings.name}. Todos os direitos reservados.</span><Link href="/admin">Administração</Link></div>
  </footer>;
}
