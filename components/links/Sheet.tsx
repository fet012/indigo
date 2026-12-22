"use client";
// components/links/Sheet.tsx — modal sheet for the links page (Wi-Fi form, event flyers).
// Bottom sheet on phones, centred on wider screens. Focus moves in and is trapped, the page
// behind is inert and doesn't scroll, Escape / tapping outside / the X close it, and focus
// returns to the button that opened it. Plain dark overlay, soft fade (off for reduced motion).
// Rendered into <body> (portal), outside the page wrapper that is made inert.
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CloseIcon } from "@/components/links/icons";

type Props = {
  open: boolean;
  onClose: () => void;
  /** id of the element that names the sheet (its heading) */
  labelledBy: string;
  /** id of the page wrapper made inert while open */
  pageId: string;
  panelClassName?: string;
  closeClassName?: string;
  children: React.ReactNode;
};

const FOCUSABLE = "a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex='-1'])";

export default function Sheet({ open, onClose, labelledBy, pageId, panelClassName = "", closeClassName = "", children }: Props) {
  const panelRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const page = document.getElementById(pageId);
    page?.setAttribute("inert", "");
    const html = document.documentElement;
    const prevOverflow = html.style.overflow;
    html.style.overflow = "hidden";

    const panel = panelRef.current;
    (panel?.querySelector<HTMLElement>(FOCUSABLE) ?? panel)?.focus({ preventScroll: true });
    const frame = requestAnimationFrame(() => setVisible(true));

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onCloseRef.current();
        return;
      }
      if (e.key !== "Tab" || !panelRef.current) return;
      const items = Array.from(panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      const inside = panelRef.current.contains(document.activeElement);
      if (e.shiftKey && (document.activeElement === first || !inside)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (document.activeElement === last || !inside)) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);

    return () => {
      cancelAnimationFrame(frame);
      setVisible(false);
      document.removeEventListener("keydown", onKeyDown);
      page?.removeAttribute("inert");
      html.style.overflow = prevOverflow;
      requestAnimationFrame(() => opener?.focus({ preventScroll: true }));
    };
  }, [open, pageId]);

  if (!open) return null;

  return createPortal(
    <div
      className={
        "fixed inset-0 z-50 flex items-end justify-center bg-[rgba(8,0,16,0.82)] sm:items-center sm:p-4 " +
        "transition-opacity duration-200 ease-out motion-reduce:transition-none " +
        "[&_*:focus-visible]:ring-brass-300 [&_*:focus-visible]:ring-offset-night " +
        (visible ? "opacity-100" : "opacity-0")
      }
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        tabIndex={-1}
        className={`relative max-h-[92dvh] w-full overflow-y-auto rounded-t-[24px] outline-none sm:max-w-md sm:rounded-[24px] ${panelClassName}`}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className={`absolute right-3 top-3 z-10 inline-flex h-11 w-11 items-center justify-center rounded-full transition-colors ${closeClassName}`}
        >
          <CloseIcon className="h-5 w-5" />
        </button>
        {children}
      </div>
    </div>,
    document.body
  );
}
