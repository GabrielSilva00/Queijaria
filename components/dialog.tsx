"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";

export function Dialog({ open, title, onClose, children, className = "", dismissible = true }: {
  open: boolean; title: string; onClose: () => void; children: ReactNode; className?: string; dismissible?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (open && dialog && !dialog.open) dialog.showModal();
    if (!open && dialog?.open) dialog.close();
  }, [open]);
  return <dialog ref={ref} className={"dialog " + className} aria-label={title} onCancel={(event) => { event.preventDefault(); if (dismissible) onClose(); }}
    onClick={(event) => { if (dismissible && event.target === event.currentTarget) onClose(); }}>
    {open && <div className="dialog-inner">
      <div className="dialog-top"><strong>{title}</strong><button type="button" className="icon-button" onClick={onClose} disabled={!dismissible} aria-label="Fechar"><X size={20} /></button></div>
      {children}
    </div>}
  </dialog>;
}
