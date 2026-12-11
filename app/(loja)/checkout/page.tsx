import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Checkout } from "@/components/checkout";
import { getSettings } from "@/lib/store";

export const metadata = { title: "Finalizar pedido", robots: { index: false, follow: false } };

export default async function CheckoutPage() {
  const { demo, accepting, message, fulfillment, payments, deliveryFee, minimum } = await getSettings();
  return <>
    <div className="page-heading"><div className="shell"><Link className="text-link" href="/catalogo"><ArrowLeft size={16} /> Catálogo</Link><h1>Finalizar pedido</h1></div></div>
    <section className="shell section checkout-section"><Checkout settings={{ demo, accepting, message, fulfillment, payments, deliveryFee, minimum }} /></section>
  </>;
}
