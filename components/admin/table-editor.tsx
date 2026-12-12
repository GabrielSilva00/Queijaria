"use client";

import { ExternalLink, QrCode } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Dialog } from "../dialog";
import { useMutation } from "./mutation";
import { type ServiceTable } from "@/lib/model";

export function TableEditor({ tables, local }: { tables: ServiceTable[]; local: boolean }) {
  const [selectedId, setSelectedId] = useState("");
  const selected = tables.find((table) => table.id === selectedId);
  return <div className="stack">
    {local && <p className="demo-note">O mapa é local. Para que celulares e tablets vejam as mesmas mesas e pedidos, configure o PostgreSQL compartilhado.</p>}
    <div className="section-heading"><p>{tables.length} {tables.length === 1 ? "mesa cadastrada" : "mesas cadastradas"}</p>
      <button className="button" type="button" onClick={() => setSelectedId("new")}>Cadastrar mesa</button></div>
    {tables.length > 0 && <div className="table-wrap"><table>
      <thead><tr><th>Mesa</th><th>Situação</th><th>Tablet</th><th>Acesso</th></tr></thead>
      <tbody>{tables.map((table) => <tr key={table.id}>
        <td><strong>Mesa {table.number}</strong></td><td>{table.active ? "Ativa" : "Desativada"}</td>
        <td>{table.tabletCode ? "Link criado" : "Sem link"}</td>
        <td><button className="text-link" type="button" onClick={() => setSelectedId(table.id)}><QrCode size={16} /> Configurar mesa {table.number}</button></td>
      </tr>)}</tbody>
    </table></div>}
    <Dialog title={selected ? "Mesa " + selected.number : "Cadastrar mesa"} open={Boolean(selected || selectedId === "new")} onClose={() => setSelectedId("")}>
      {selectedId && <TableForm key={selectedId} table={selected} onCreated={() => setSelectedId("")} />}
      {selected && <TableLinks table={selected} />}
    </Dialog>
  </div>;
}

function TableForm({ table, onCreated }: { table?: ServiceTable; onCreated: () => void }) {
  const { run, error, success, pending } = useMutation();
  const [rotation, setRotation] = useState<"table" | "tablet">();
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    if (rotation && !window.confirm("Gerar um novo link desativa o link anterior. Continuar?")) return;
    void run("admin/tables", {
      id: table?.id, number: Number(data.get("number")), active: data.has("active"),
      tablet: data.has("tablet"), rotate: rotation,
    }, "Mesa salva.", table ? () => setRotation(undefined) : onCreated);
  }
  return <form className="stack" onSubmit={submit}>
    <label className="field">Número da mesa<input name="number" type="number" min={1} max={999} step={1} required defaultValue={table?.number} /></label>
    <fieldset className="flag-options"><legend>Acessos</legend>
      <label><input type="checkbox" name="active" defaultChecked={table?.active ?? true} /> Aceitar pedidos nesta mesa</label>
      <label><input type="checkbox" name="tablet" defaultChecked={Boolean(table?.tabletCode)} /> Habilitar link de vinculação do tablet</label>
    </fieldset>
    {table && <label className="field">Renovar link<select value={rotation ?? ""} onChange={(event) => setRotation(event.target.value as typeof rotation || undefined)}>
      <option value="">Manter os links atuais</option><option value="table">QR Code e NFC</option>
      {table.tabletCode && <option value="tablet">Tablet da mesa</option>}
    </select></label>}
    {error && <p className="error" role="alert">{error}</p>}
    {success && <p className="success" role="status">{success}</p>}
    <button className="button" type="submit" disabled={pending}>{pending ? "Salvando…" : "Salvar mesa"}</button>
  </form>;
}

type NfcReader = { write(data: { records: { recordType: "url"; data: string }[] }): Promise<void> };

function TableLinks({ table }: { table: ServiceTable }) {
  const [qr, setQr] = useState<{ code: string; url: string }>();
  const [feedback, setFeedback] = useState("");
  const [busy, setBusy] = useState(false);
  const publicPath = "/mesa/" + table.code;
  const tabletPath = table.tabletCode ? "/mesa/" + table.tabletCode : null;
  const resolve = (path: string) => new URL(path, window.location.origin).href;

  async function generate() {
    setBusy(true);
    setFeedback("");
    try {
      const generator = await import("qrcode");
      setQr({ code: table.code, url: await generator.toDataURL(resolve(publicPath), { width: 520, margin: 4, errorCorrectionLevel: "M" }) });
    } catch {
      setFeedback("Não consegui gerar o QR Code. Tente novamente.");
    } finally {
      setBusy(false);
    }
  }

  async function copy(path: string) {
    try {
      await navigator.clipboard.writeText(resolve(path));
      setFeedback("Link copiado.");
    } catch {
      setFeedback("Abra o link e copie o endereço pela barra do navegador.");
    }
  }

  async function writeNfc() {
    const Reader = (window as Window & { NDEFReader?: new () => NfcReader }).NDEFReader;
    if (!Reader) {
      setFeedback("Neste aparelho, copie o link NFC e grave-o como URL no aplicativo da etiqueta.");
      return;
    }
    setBusy(true);
    setFeedback("Aproxime uma etiqueta NFC gravável.");
    try {
      await new Reader().write({ records: [{ recordType: "url", data: resolve(publicPath) }] });
      setFeedback("Link gravado na etiqueta NFC.");
    } catch {
      setFeedback("A etiqueta não foi gravada. Você pode copiar o link e usar um aplicativo NFC.");
    } finally {
      setBusy(false);
    }
  }

  return <section className="stack table-links">
    <h2>QR Code, NFC e tablet</h2>
    <div className="form-actions">
      <a className="text-link" href={publicPath} target="_blank" rel="noreferrer">Abrir cardápio da mesa <ExternalLink size={14} /></a>
      <button className="button outline small" type="button" disabled={busy} onClick={generate}>Gerar QR Code</button>
      <button className="button outline small" type="button" onClick={() => copy(publicPath)}>Copiar link NFC</button>
      <button className="button outline small" type="button" disabled={busy} onClick={writeNfc}>Gravar NFC</button>
    </div>
    {qr?.code === table.code && <div className="table-qr">
      <img width={164} height={164} alt={`QR Code da mesa ${table.number}`} src={qr.url} />
      <a className="button outline small" href={qr.url} download={`mesa-${table.number}.png`}>Baixar QR Code</a>
    </div>}
    {tabletPath && <div className="stack">
      <p className="muted">Abra o link de vinculação no tablet e adicione a página <code>/tablet</code> à tela inicial.</p>
      <div className="form-actions"><a className="text-link" href={tabletPath} target="_blank" rel="noreferrer">Abrir vínculo do tablet</a>
        <button className="button outline small" type="button" onClick={() => copy(tabletPath)}>Copiar link do tablet</button></div>
    </div>}
    {feedback && <p className="muted" role="status">{feedback}</p>}
  </section>;
}
