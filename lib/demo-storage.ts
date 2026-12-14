"use client";

import { useSyncExternalStore } from "react";
import { demoFixture, newDemoState, restoreDemoVisits, type DemoState } from "./demo-data";

const storageKey = "dalbello-demo-v1";
const evt = "dalbello-demo-change";
let lastRaw: string | null | undefined;
let snapshot = demoFixture;

function fromBrowser(): DemoState {
  let raw: string | null;
  try { raw = localStorage.getItem(storageKey); } catch { return demoFixture; }
  if (raw === lastRaw) return snapshot;
  lastRaw = raw;
  snapshot = newDemoState();
  if (raw) {
    try {
      const stored = JSON.parse(raw) as DemoState;
      if (stored.settings?.demo && Array.isArray(stored.categories) && Array.isArray(stored.products) &&
        Array.isArray(stored.orders) && stored.tokens && typeof stored.tokens === "object") {
        snapshot = restoreDemoVisits({ ...stored, tables: Array.isArray(stored.tables) ? stored.tables : demoFixture.tables });
      }
    } catch { /* Recover the demo catalog if browser data is invalid. */ }
  }
  return snapshot;
}

function subscribe(notify: () => void) {
  function storageChanged(event: StorageEvent) {
    if (event.key === storageKey || event.key === null) notify();
  }
  window.addEventListener("storage", storageChanged);
  window.addEventListener(evt, notify);
  return () => {
    window.removeEventListener("storage", storageChanged);
    window.removeEventListener(evt, notify);
  };
}

export function useDemoState() {
  return useSyncExternalStore(subscribe, fromBrowser, () => demoFixture);
}

export function updateDemo<T>(mutate: (draft: DemoState) => T): Promise<T> {
  const update = () => {
    const draft = structuredClone(fromBrowser());
    const result = mutate(draft);
    try {
      localStorage.setItem(storageKey, JSON.stringify(draft));
    } catch {
      throw new Error("Não foi possível salvar a demonstração neste navegador.");
    }
    window.dispatchEvent(new Event(evt));
    return result;
  };
  return navigator.locks ? navigator.locks.request(storageKey, update) : Promise.resolve().then(update);
}
