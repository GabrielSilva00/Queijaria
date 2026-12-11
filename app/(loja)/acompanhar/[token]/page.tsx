import { notFound } from "next/navigation";
import { DemoTracking } from "@/components/demo-shop";
import { TrackingContent } from "@/components/tracking-content";
import { usesDemoJson } from "@/lib/storage-mode";
import { getSettings, trackedOrder } from "@/lib/store";

export const metadata = { title: "Acompanhar pedido", robots: { index: false, follow: false } };

export default async function TrackingPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (usesDemoJson()) return <DemoTracking token={token} />;
  const [order, settings] = await Promise.all([trackedOrder(token), getSettings()]);
  if (!order) notFound();
  return <TrackingContent order={order} settings={settings} />;
}
