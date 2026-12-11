import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { DemoCheckout } from "@/components/demo-shop";
import { usesDemoJson } from "@/lib/storage-mode";
import { Checkout } from "@/components/checkout";
import { getSettings } from "@/lib/store";

export const metadata = { title: "Finalizar pedido", robots: { index: false, follow: false } };

export default async function CheckoutPage() {
  const settings = usesDemoJson() ? null : await getSettings().then(({
    demo, accepting, message, fulfillment, payments, deliveryFee, minimum,
  }) => ({ demo, accepting, message, fulfillment, payments, deliveryFee, minimum }));
  return <>
    <div className="page-heading"><div className="shell"><Link className="text-link" href="/catalogo"><ArrowLeft size={16} /> Catálogo</Link><h1>Finalizar pedido</h1></div></div>
    <section className="shell section checkout-section">{settings ? <Checkout settings={settings} /> : <DemoCheckout />}</section>
  </>;
}
