"use client";

import type { FormEvent } from "react";
import { fulfillmentLabels, paymentLabels, type Settings } from "@/lib/model";
import { parsePrice, useMutation } from "./mutation";

const contactFields = [
  ["name", "Nome da empresa", 100], ["logo", "URL do logotipo (Cloudinary ou Supabase)", 500],
  ["phone", "Telefone", 30], ["whatsapp", "WhatsApp com DDD", 30], ["address", "Endereço", 300],
  ["hours", "Horários de funcionamento", 300], ["maps", "Link do Google Maps", 500], ["instagram", "Link do Instagram", 500],
] as const;

export function SettingsForm({ settings, local = false }: { settings: Settings; local?: boolean }) {
  const { pending, error, success, run } = useMutation();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const contact = Object.fromEntries(contactFields.map(([key]) => [key, data.get(key)]));
    void run("admin/settings", {
      ...contact, story: data.get("story"), message: data.get("message"), pixInstructions: data.get("pixInstructions"),
      demo: local || data.has("demo"), accepting: data.has("accepting"), fulfillment: data.getAll("fulfillment"),
      payments: data.getAll("payment"), deliveryFee: parsePrice(data.get("deliveryFee")), minimum: parsePrice(data.get("minimum")),
    }, "Configurações salvas.");
  }

  return <form className="settings-form stack" onSubmit={submit}>
    <section className="panel stack"><h2>Loja e contato</h2>
      <div className="form-grid">{contactFields.map(([key, label, length]) => <label className="field" key={key}>
        {label}<input name={key} defaultValue={settings[key]} maxLength={length} required={key === "name"} />
      </label>)}</div>
      <label className="field">Apresentação da queijaria<textarea name="story" defaultValue={settings.story} rows={4} maxLength={1800} /></label>
    </section>
    <section className="panel stack"><h2>Operação dos pedidos</h2>
      <fieldset className="flag-options"><legend>Funcionamento</legend>
        <label><input type="checkbox" name="accepting" defaultChecked={settings.accepting} /> Receber pedidos online</label>
        {!local && <label><input type="checkbox" name="demo" defaultChecked={settings.demo} /> Identificar a loja como demonstração</label>}
      </fieldset>
      <label className="field">Mensagem quando indisponível<textarea name="message" defaultValue={settings.message} rows={2} maxLength={300} /></label>
      <div className="form-grid">
        <fieldset className="flag-options"><legend>Recebimento</legend>
          {Object.entries(fulfillmentLabels).filter(([key]) => key !== "table").map(([key, label]) => <label key={key}><input type="checkbox" name="fulfillment" value={key}
            defaultChecked={settings.fulfillment.some((value) => value === key)} /> {label}</label>)}
        </fieldset>
        <fieldset className="flag-options"><legend>Pagamento</legend>
          {Object.entries(paymentLabels).filter(([key]) => key !== "onsite").map(([key, label]) => <label key={key}><input type="checkbox" name="payment" value={key}
            defaultChecked={settings.payments.some((value) => value === key)} /> {label}</label>)}
        </fieldset>
        <label className="field">Taxa fixa de entrega (R$)<input name="deliveryFee" inputMode="decimal" required defaultValue={(settings.deliveryFee / 100).toFixed(2)} /></label>
        <label className="field">Pedido mínimo (R$)<input name="minimum" inputMode="decimal" required defaultValue={(settings.minimum / 100).toFixed(2)} /></label>
      </div>
      <label className="field">Instruções para Pix<textarea name="pixInstructions" defaultValue={settings.pixInstructions} maxLength={500} rows={3} /></label>
    </section>
    {success && <p className="success" role="status">{success}</p>}
    {error && <p className="error" role="alert">{error}</p>}
    <button type="submit" className="button" disabled={pending}>{pending ? "Salvando…" : "Salvar configurações"}</button>
  </form>;
}
