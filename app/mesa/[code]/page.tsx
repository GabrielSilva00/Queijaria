import { TableMenu, DemoTableMenu, TableUnavailable } from "@/components/table-menu";
import { categories, getSettings, products } from "@/lib/store";
import { usesDemoJson } from "@/lib/storage-mode";
import { tableAccess } from "@/lib/tables";

export const dynamic = "force-dynamic";
export const metadata = { title: "Pedido na mesa", robots: { index: false, follow: false } };

export default async function TablePage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  if (usesDemoJson()) return <DemoTableMenu code={code} />;
  const table = await tableAccess(code);
  if (!table) return <TableUnavailable />;
  const [settings, groups, catalog] = await Promise.all([getSettings(), categories(), products()]);
  return <TableMenu table={table} settings={settings} categories={groups} products={catalog} />;
}
