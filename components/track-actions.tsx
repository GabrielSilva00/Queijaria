"use client";

import { Copy, RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

export function TrackActions() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState("");
  async function copy() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setMessage("Link copiado.");
    } catch {
      setMessage("Copie o endereço desta página para guardar o link.");
    }
  }
  return <div className="stack">
    <div className="form-actions">
      <button type="button" className="button outline" onClick={() => startTransition(() => router.refresh())} disabled={pending}><RefreshCw size={16} /> {pending ? "Atualizando…" : "Atualizar status"}</button>
      <button type="button" className="button outline" onClick={copy}><Copy size={16} /> Copiar link privado</button>
    </div>
    <p className="muted" role="status">{message}</p>
  </div>;
}
