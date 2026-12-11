"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ArrowRight, LogOut } from "lucide-react";
import { messageOf, post } from "@/lib/client";
import { Dialog } from "../dialog";

export function AdminAccess({ demo }: { demo: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(true);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  function close() {
    setOpen(false);
    router.replace("/", { scroll: false });
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setPending(true);
    setError("");
    try {
      await post("auth/login", { email: data.get("email"), password: data.get("password") });
      router.replace("/admin");
      router.refresh();
    } catch (error) {
      setError(messageOf(error));
      setPending(false);
    }
  }

  return <Dialog title="Acesso administrativo" open={open} onClose={close} className="admin-access-dialog">
    <form className="stack" onSubmit={submit}>
      <label className="field">E-mail<input name="email" type="email" required maxLength={150} autoComplete="username" /></label>
      <label className="field">Senha<input name="password" type="password" required maxLength={200} autoComplete="current-password" /></label>
      {error && <p className="error" role="alert">{error}</p>}
      <button type="submit" className="button full" disabled={pending}>{pending ? "Entrando…" : "Entrar"} <ArrowRight size={17} /></button>
      {demo && <p className="demo-note">Ambiente de demonstração. As credenciais estão no README do projeto.</p>}
    </form>
  </Dialog>;
}

export function Logout() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  async function logout() {
    setPending(true);
    setError("");
    try {
      await post("auth/logout");
      router.replace("/");
      router.refresh();
    } catch (error) {
      setError(messageOf(error));
      setPending(false);
    }
  }
  return <div>
    <button type="button" className="button outline small" disabled={pending} onClick={logout}><LogOut size={16} /> Sair</button>
    {error && <p role="alert" className="error">{error}</p>}
  </div>;
}
