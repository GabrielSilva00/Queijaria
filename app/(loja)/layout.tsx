import { DemoShop } from "@/components/demo-shop";
import { usesDemoJson } from "@/lib/storage-mode";
import { CartProvider } from "@/components/cart";
import { StoreFooter } from "@/components/store-footer";
import { StoreHeader } from "@/components/store-header";
import { getSettings, products } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  if (usesDemoJson()) return <DemoShop>{children}</DemoShop>;
  const [settings, catalog] = await Promise.all([getSettings(), products()]);
  return <CartProvider products={catalog}>
    <StoreHeader settings={settings} />
    <main id="conteudo">{children}</main>
    <StoreFooter settings={settings} />
  </CartProvider>;
}
