import { AdminAccess } from "@/components/admin/login";
import { HomeContent } from "@/components/home-content";
import { DemoHome } from "@/components/demo-shop";
import { usesDemoJson } from "@/lib/storage-mode";
import { getSettings, products } from "@/lib/store";

export default async function Home({ searchParams }: { searchParams: Promise<{ painel?: string }> }) {
  if (usesDemoJson()) return <DemoHome />;
  const [settings, catalog, params] = await Promise.all([getSettings(), products(), searchParams]);
  return <>
    {params.painel === "1" && <AdminAccess demo={process.env.ENABLE_DEMO_ADMIN === "1"} />}
    <HomeContent settings={settings} products={catalog} />
  </>;
}
