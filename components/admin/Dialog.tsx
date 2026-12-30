"use client";
// Staff dialog. Native <dialog>: keeps focus inside, closes with Escape, sits above everything.
import { useEffect, useRef } from "react";
import { admin } from "@/lib/adminUi";

/** Title on the left, "Close" on the right. */
export function DialogHeader({ id, title, onClose }: { id: string; title: string; onClose: () => void }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <h2 id={id} className="min-w-0 text-xl font-bold leading-snug text-gray-950 [overflow-wrap:anywhere]">{title}</h2>
      <button type="button" onClick={onClose} className={`${admin.link} -mt-2 shrink-0`}>Close</button>
    </div>
  );
}

export default function Dialog({ labelledBy, onClose, width = "max-w-xl", children }: {
  labelledBy: string;
  onClose: () => void;
  width?: string;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const opener = useRef<Element | null>(null);
  const pressedOutside = useRef(false); // so dragging out of a field while selecting text doesn't close it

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
      onMouseDown={(e) => { pressedOutside.current = e.target === e.currentTarget; }}
      onClick={(e) => pressedOutside.current && e.target === e.currentTarget && e.currentTarget.close()}
      className={`${admin.dialog} ${admin.ringLight} ${width}`}
    >
      {/* The padding lives here, so a click on the dialog itself is always a click outside. */}
      <div className="p-5 sm:p-6">{children}</div>
    </dialog>
  );
}
