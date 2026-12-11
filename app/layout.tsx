import type { Metadata } from "next";
import "@fontsource/baskervville/400.css";
import "@fontsource-variable/instrument-sans";
import { usesDemoJson } from "@/lib/storage-mode";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL ?? (process.env.VERCEL_URL ? "https://" + process.env.VERCEL_URL : "http://localhost:3000")),
  title: { default: "Queijaria DalBello · Queijos e laticínios", template: "%s · Queijaria DalBello" },
  description: "Conheça os queijos, laticínios, doces e geleias da seleção DalBello Jersey.",
  openGraph: {
    type: "website", locale: "pt_BR", siteName: "Queijaria DalBello",
    title: "Queijaria DalBello · Queijos e laticínios",
    description: "Explore a seleção DalBello Jersey e monte seu pedido.",
    images: [{ url: "/images/mesa.webp", alt: "Queijo artesanal cortado sobre uma mesa de madeira" }],
  },
  icons: { icon: "/mark.svg" },
};

export default function Layout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="pt-BR"><body data-storage={usesDemoJson() ? "json" : "postgres"}><a className="skip-link" href="#conteudo">Ir para o conteúdo</a>{children}</body></html>;
}
