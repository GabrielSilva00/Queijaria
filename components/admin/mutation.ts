"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { messageOf, post } from "@/lib/client";

export function useMutation() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function run(path: string, payload: unknown, message: string, done?: () => void) {
    if (pending) return;
    setPending(true);
    setError("");
    setSuccess("");
    try {
      await post(path, payload);
      setSuccess(message);
      done?.();
      if (document.body.dataset.storage !== "json") router.refresh();
    } catch (error) {
      setError(messageOf(error));
    } finally {
      setPending(false);
    }
  }

  return { pending, error, success, run };
}

export function parsePrice(value: FormDataEntryValue | null) {
  const raw = String(value ?? "").trim();
  if (!/^\d{1,5}(?:[.,]\d{1,2})?$/.test(raw)) return NaN;
  return Math.round(Number(raw.replace(",", ".")) * 100);
}
