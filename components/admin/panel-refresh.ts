"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

export function usePanelRefresh(local: boolean) {
  const router = useRouter();

  useEffect(() => {
    if (local) return;
    const refresh = () => {
      if (document.visibilityState === "visible") router.refresh();
    };
    const interval = setInterval(refresh, 5000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [local, router]);
}
