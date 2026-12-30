"use client";
// Styled replacements for window.confirm() and alert(). Wraps the dashboard once.
import { createContext, useCallback, useContext, useMemo, useState } from "react";
import Dialog from "@/components/admin/Dialog";
import { admin } from "@/lib/adminUi";

type Ask = { title: string; body?: string; action: string; danger?: boolean };
type Feedback = { confirmAction: (ask: Ask) => Promise<boolean>; showError: (text: string) => void };

const Context = createContext<Feedback | null>(null);

export function useFeedback() {
  const value = useContext(Context);
  if (!value) throw new Error("useFeedback needs FeedbackProvider");
  return value;
}

export function FeedbackProvider({ children }: { children: React.ReactNode }) {
  const [ask, setAsk] = useState<(Ask & { answer: (yes: boolean) => void }) | null>(null);
  const [error, setError] = useState("");

  const confirmAction = useCallback((a: Ask) => new Promise<boolean>((answer) => setAsk({ ...a, answer })), []);
  const value = useMemo(() => ({ confirmAction, showError: setError }), [confirmAction]);
  const reply = (yes: boolean) => {
    ask?.answer(yes);
    setAsk(null);
  };

  return (
    <Context.Provider value={value}>
      {children}
      {ask && (
        <Dialog labelledBy="confirm-title" onClose={() => reply(false)} width="max-w-md">
          <h2 id="confirm-title" className={admin.h3}>{ask.title}</h2>
          {ask.body && <p className="mt-2 whitespace-pre-line text-sm font-medium text-gray-950">{ask.body}</p>}
          <div className="mt-6 flex flex-wrap justify-end gap-2">
            <button type="button" onClick={() => reply(false)} className={admin.btnOutline}>Cancel</button>
            <button type="button" onClick={() => reply(true)} className={ask.danger ? admin.btnDanger : admin.btn}>{ask.action}</button>
          </div>
        </Dialog>
      )}
      <div role="alert" className={`fixed inset-x-4 bottom-4 z-50 mx-auto max-w-md ${admin.ringLight}`}>
        {error && (
          <div className={`${admin.noticeBox} ${admin.notice.bad} flex items-center justify-between gap-4 shadow-soft`}>
            <p>{error}</p>
            <button type="button" onClick={() => setError("")} className="h-11 shrink-0 px-2 underline underline-offset-4">Dismiss</button>
          </div>
        )}
      </div>
    </Context.Provider>
  );
}
