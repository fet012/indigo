"use client";
// Staff dialog. Native <dialog>: keeps focus inside, closes with Escape, sits above everything.
import { useEffect, useRef } from "react";
import { admin } from "@/lib/adminUi";

export default function Dialog({ labelledBy, onClose, width = "max-w-xl", children }: {
  labelledBy: string;
  onClose: () => void;
  width?: string;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const opener = useRef<Element | null>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    opener.current ??= document.activeElement;
    if (!dialog.open) dialog.showModal();
    return () => {
      // The dialog is usually removed by its parent, so focus has to be handed back here.
      requestAnimationFrame(() => {
        if (!dialog.isConnected && opener.current instanceof HTMLElement) opener.current.focus();
      });
    };
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={labelledBy}
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
      className={`${admin.dialog} ${admin.ringLight} ${width}`}
    >
      {/* The padding lives here, so a click on the dialog itself is always a click outside. */}
      <div className="p-5 sm:p-6">{children}</div>
    </dialog>
  );
}
