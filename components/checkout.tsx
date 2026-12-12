"use client";

import { ArrowLeft, ArrowRight, LockKeyhole } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { messageOf, post } from "@/lib/client";
import { cartKey, fulfillmentLabels, money, paymentLabels, type Address, type Customer, type Settings } from "@/lib/model";
import { addressSchema, checkoutSchema, customerSchema } from "@/lib/validation";
import { useCart } from "./cart";

const steps = ["Seus dados", "Recebimento", "Pagamento"];
const emptyAddress: Address = { postalCode: "", street: "", number: "", district: "", extra: "", reference: "" };

export function Checkout({ settings }: { settings: Pick<Settings, "demo" | "accepting" | "message" | "fulfillment" | "payments" | "deliveryFee" | "minimum"> }) {
  const cart = useCart();
  const router = useRouter();
  const requestKey = useRef("");
  const [step, setStep] = useState(0);
  const [customer, setCustomer] = useState<Customer>({ name: "", phone: "", email: "" });
  const [fulfillment, setFulfillment] = useState<Settings["fulfillment"][number]>(settings.fulfillment[0]);
  const [address, setAddress] = useState<Address>(emptyAddress);
  const [payment, setPayment] = useState<Settings["payments"][number]>(settings.payments[0]);
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [completed, setCompleted] = useState(false);
  const fee = fulfillment === "delivery" ? settings.deliveryFee : 0;

  function move(next: number) {
    setError("");
    setStep(next);
    requestAnimationFrame(() => document.getElementById("checkout-step")?.focus());
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    const stepValidation = step === 0 ? customerSchema.safeParse(customer)
      : step === 1 && fulfillment === "delivery" ? addressSchema.safeParse(address) : undefined;
    if (stepValidation && !stepValidation.success) {
      setError(stepValidation.error.issues[0].message);
      return;
    }
    if (step < steps.length - 1) {
      move(step + 1);
      return;
    }
    if (pending || cart.unavailable) return;
    requestKey.current ||= crypto.randomUUID();
    const parsed = checkoutSchema.safeParse({
      requestKey: requestKey.current, customer, fulfillment, address: fulfillment === "delivery" ? address : undefined,
      payment, notes, lines: cart.lines, quote: { subtotal: cart.subtotal, fee },
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0].message);
      return;
    }
    setError("");
    setPending(true);
    try {
      const result = await post<{ token: string }>("orders", parsed.data);
      setCompleted(true);
      cart.clear();
      router.replace("/acompanhar/" + result.token);
    } catch (error) {
      setError(messageOf(error));
      setPending(false);
    }
  }

  if (!cart.loaded || completed) return <div className="empty" role="status">{completed ? "Abrindo o seu pedido…" : "Carregando carrinho…"}</div>;
  if (!cart.count) return <div className="empty"><p>Adicione produtos para fazer um pedido.</p><Link className="button" href="/catalogo">Ver catálogo</Link></div>;
  if (!settings.accepting || cart.unavailable) return <div className="empty">
    <p role="alert">{cart.unavailable ? "O carrinho contém itens indisponíveis." : settings.message || "Os pedidos estão indisponíveis no momento."}</p>
    <button type="button" className="button" onClick={() => cart.setOpened(true)}>Revisar carrinho</button>
  </div>;

  return <div className="checkout-grid">
    <div>
      <ol className="steps" aria-label="Etapas do pedido">
        {steps.map((label, index) => <li key={label} aria-current={index === step ? "step" : undefined} className={index < step ? "done" : ""}><span>{index + 1}</span>{label}</li>)}
      </ol>
      <form className="panel stack checkout-form" onSubmit={submit}>
        <h2 id="checkout-step" tabIndex={-1}>{steps[step]}</h2>
        {step === 0 && <>
          <label className="field">Nome completo<input autoComplete="name" value={customer.name} required minLength={3} maxLength={100}
            onChange={(event) => setCustomer({ ...customer, name: event.target.value })} /></label>
          <label className="field">Telefone ou WhatsApp<input type="tel" inputMode="tel" autoComplete="tel" value={customer.phone} required minLength={10} maxLength={24}
            onChange={(event) => setCustomer({ ...customer, phone: event.target.value })} /></label>
          <label className="field">E-mail <small>opcional</small><input type="email" autoComplete="email" maxLength={150} value={customer.email}
            onChange={(event) => setCustomer({ ...customer, email: event.target.value })} /></label>
        </>}
        {step === 1 && <>
          <fieldset className="options"><legend>Como quer receber?</legend>
            {settings.fulfillment.map((option) => <label key={option}><input type="radio" name="fulfillment" checked={fulfillment === option}
              onChange={() => setFulfillment(option)} /><span>{fulfillmentLabels[option]}</span>{option === "delivery" && <strong>{money(settings.deliveryFee)}</strong>}</label>)}
          </fieldset>
          {fulfillment === "delivery" && <div className="form-grid">
            <AddressField label="CEP" field="postalCode" address={address} setAddress={setAddress} maxLength={10} autoComplete="postal-code" />
            <AddressField label="Rua" field="street" address={address} setAddress={setAddress} maxLength={120} autoComplete="address-line1" />
            <AddressField label="Número" field="number" address={address} setAddress={setAddress} maxLength={20} />
            <AddressField label="Bairro" field="district" address={address} setAddress={setAddress} maxLength={80} />
            <AddressField label="Complemento" field="extra" address={address} setAddress={setAddress} maxLength={100} autoComplete="address-line2" optional />
            <AddressField label="Referência" field="reference" address={address} setAddress={setAddress} maxLength={140} optional />
          </div>}
        </>}
        {step === 2 && <>
          <fieldset className="options"><legend>Como quer pagar?</legend>
            {settings.payments.map((option) => <label key={option}><input type="radio" name="payment" checked={payment === option}
              onChange={() => setPayment(option)} />{paymentLabels[option]}</label>)}
          </fieldset>
          <label className="field">Observações do pedido <small>opcional</small><textarea rows={3} maxLength={500} value={notes} onChange={(event) => setNotes(event.target.value)} /></label>
        </>}
        {settings.minimum > cart.subtotal && <p className="error" role="alert">O pedido mínimo é de {money(settings.minimum)} em produtos.</p>}
        {error && <p className="error" role="alert">{error}</p>}
        <div className="form-actions">
          {step > 0 && <button type="button" className="button outline" onClick={() => move(step - 1)} disabled={pending}><ArrowLeft size={16} /> Voltar</button>}
          <button type="submit" className="button" disabled={pending || settings.minimum > cart.subtotal}>
            {pending ? "Enviando pedido…" : step === 2 ? "Enviar pedido" : "Continuar"} <ArrowRight size={16} />
          </button>
        </div>
      </form>
    </div>
    <aside className="panel stack checkout-summary">
      <div className="section-heading"><h2>Seu pedido</h2><button type="button" className="text-link" onClick={() => cart.setOpened(true)}>Editar</button></div>
      <ul className="compact-list">{cart.entries.map(({ line, product, variant }) => <li key={cartKey(line)}>
        <div><strong>{line.quantity} × {product?.name}</strong><p>{variant?.label}</p></div><span>{money(line.quantity * (variant?.price ?? 0))}</span>
      </li>)}</ul>
      <dl className="totals"><div><dt>Subtotal</dt><dd>{money(cart.subtotal)}</dd></div><div><dt>Entrega</dt><dd>{fulfillment === "delivery" ? money(fee) : "Retirada"}</dd></div>
        <div className="summary-total"><dt>Total</dt><dd>{money(cart.subtotal + fee)}</dd></div></dl>
      {settings.demo && <p className="demo-note">Pedido de demonstração. Use dados fictícios.</p>}
      <p className="muted inline-icon"><LockKeyhole size={15} /> Finalização sem criar conta.</p>
    </aside>
  </div>;
}

function AddressField({ label, field, address, setAddress, maxLength, optional = false, autoComplete }: {
  label: string; field: keyof Address; address: Address; setAddress: (address: Address) => void;
  maxLength: number; optional?: boolean; autoComplete?: string;
}) {
  return <label className="field">{label}{optional && <small>opcional</small>}
    <input value={address[field] ?? ""} onChange={(event) => setAddress({ ...address, [field]: event.target.value })}
      inputMode={field === "postalCode" ? "numeric" : undefined} required={!optional} maxLength={maxLength} autoComplete={autoComplete} />
  </label>;
}
