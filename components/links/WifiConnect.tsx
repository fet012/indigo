"use client";
// components/links/WifiConnect.tsx — "Connect to Wi-Fi" on the links page, QR version only.
// Opens a sheet: a recognised device (Wi-Fi token, or one that has checked in at /welcome) skips
// straight to the network details; otherwise a short form (POST /api/wifi). Fully separate from
// the welcome appetizer: no walk-in, no visit, no reward. The check-in is only read here.
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Sheet from "@/components/links/Sheet";
import PhoneInput from "@/components/PhoneInput";
import { WifiIcon } from "@/components/links/icons";
import { isKnownDevice, readWalkinToken } from "@/lib/walkinDevice";
import { DEFAULT_PHONE_COUNTRY, normalizePhone } from "@/lib/phone";
import { FAKE_EMAIL_MESSAGE, isFakeEmail } from "@/lib/fakeEmail";
import { labelCls, fieldCls, btnPrimary, errorTextCls } from "@/lib/ui";

const WIFI_TOKEN_KEY = "indigo_wifi_token";

type Wifi = { name: string; password: string } | null;
type Stage = "checking" | "form" | "done";

const read = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const save = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* private mode: form next time */ } };
const drop = (k: string) => { try { localStorage.removeItem(k); } catch { /* ignore */ } };

async function postWifi(body: object) {
  const res = await fetch("/api/wifi", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data };
}

/** `children`: what the button shows, if not the plain icon and label. */
export default function WifiConnect({ className, pageId, children }: { className: string; pageId: string; children?: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [stage, setStage] = useState<Stage>("checking");
  const [wifi, setWifi] = useState<Wifi>(null);
  const close = useCallback(() => setOpen(false), []);

  // On open: try a remembered device first (Wi-Fi token, then the check-in). No visit is logged.
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    (async () => {
      setStage("checking");
      const wifiToken = read(WIFI_TOKEN_KEY);
      const walkinToken = readWalkinToken();
      const attempts = [
        wifiToken && { token: wifiToken },
        walkinToken ? { token: walkinToken } : isKnownDevice() && { device: true },
      ];
      for (const body of attempts) {
        if (!body) continue;
        try {
          const r = await postWifi(body);
          if (cancelled) return;
          if (r.ok) {
            setWifi(r.data.wifi ?? null);
            setStage("done");
            return;
          }
          if (r.status === 401 && body === attempts[0]) drop(WIFI_TOKEN_KEY);
        } catch {
          /* offline: fall through to the form */
        }
      }
      if (!cancelled) setStage("form");
    })();
    return () => { cancelled = true; };
  }, [open]);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={className}>
        {children ?? (
          <>
            <WifiIcon />
            <span>Connect to Wi-Fi</span>
          </>
        )}
      </button>

      <Sheet
        open={open}
        onClose={close}
        labelledBy="wifi-title"
        pageId={pageId}
        tone="porcelain"
        panelClassName="bg-porcelain text-ink"
        closeClassName="text-indigo-900 hover:bg-cream"
      >
        <div className="px-6 pb-8 pt-6">
          <h2 id="wifi-title" className="pr-12 font-display text-[1.75rem] font-semibold leading-tight text-indigo-950">
            Connect to Wi-Fi
          </h2>
          {stage === "checking" && <p className="mt-4 pb-6 text-[0.9375rem] text-muted" role="status">One moment…</p>}
          {stage === "form" && (
            <WifiForm
              onDone={(token, details) => {
                save(WIFI_TOKEN_KEY, token);
                setWifi(details);
                setStage("done");
              }}
            />
          )}
          {stage === "done" && <WifiDetails wifi={wifi} />}
        </div>
      </Sheet>
    </>
  );
}

function WifiForm({ onDone }: { onDone: (token: string, wifi: Wifi) => void }) {
  const [firstName, setFirstName] = useState("");
  const [email, setEmail] = useState("");
  const [phoneCountry, setPhoneCountry] = useState<string>(DEFAULT_PHONE_COUNTRY);
  const [phone, setPhone] = useState("");
  const [consent, setConsent] = useState(false);
  const [marketing, setMarketing] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!firstName.trim()) return setError("Please enter your first name.");
    if (!normalizePhone(phoneCountry, phone)) return setError("Please enter a valid phone number.");
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError("Please enter a valid email address.");
    if (isFakeEmail(email)) return setError(FAKE_EMAIL_MESSAGE.wifi);
    if (!consent) return setError("Please accept the privacy policy to continue.");

    setSubmitting(true);
    try {
      const r = await postWifi({ firstName, email, phoneCountry, phone, consent, marketing });
      if (r.ok && r.data.deviceToken) onDone(r.data.deviceToken, r.data.wifi ?? null);
      else setError(r.data.message || "Something went wrong. Please try again.");
    } catch {
      setError("You seem to be offline. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="mt-2 motion-safe:animate-fade-in">
      <p className="text-[0.9375rem] leading-relaxed text-muted">A few details and you&apos;re online.</p>

      <div className="mt-5 space-y-4">
        <div>
          <label htmlFor="wifi-first" className={labelCls}>First name</label>
          <input id="wifi-first" autoComplete="given-name" maxLength={60} value={firstName}
            onChange={(e) => setFirstName(e.target.value)} className={fieldCls} />
        </div>
        <div>
          <label htmlFor="wifi-phone" className={labelCls}>Phone</label>
          <PhoneInput id="wifi-phone" country={phoneCountry} phone={phone}
            onCountryChange={setPhoneCountry} onPhoneChange={setPhone} />
        </div>
        <div>
          <label htmlFor="wifi-email" className={labelCls}>Email</label>
          <input id="wifi-email" type="email" inputMode="email" autoComplete="email" maxLength={254} value={email}
            onChange={(e) => setEmail(e.target.value)} className={fieldCls} />
        </div>

        <label className="flex min-h-[44px] cursor-pointer items-start gap-3 text-[0.9375rem] leading-snug text-ink">
          <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)}
            className="mt-0.5 h-5 w-5 shrink-0 accent-indigo-500" />
          <span>
            I agree to the{" "}
            <Link href="/privacy" target="_blank" className="font-semibold text-indigo-500 underline underline-offset-2">privacy policy</Link>.
          </span>
        </label>
        <label className="flex min-h-[44px] cursor-pointer items-start gap-3 text-[0.9375rem] leading-snug text-ink">
          <input type="checkbox" checked={marketing} onChange={(e) => setMarketing(e.target.checked)}
            className="mt-0.5 h-5 w-5 shrink-0 accent-indigo-500" />
          <span>Send me news about events and offers at Indigo (optional).</span>
        </label>
      </div>

      {error && <p role="alert" className={errorTextCls}>{error}</p>}

      <button type="submit" disabled={submitting} className={`${btnPrimary} mt-6 w-full`}>
        {submitting ? "Connecting…" : "Get Wi-Fi details"}
      </button>
    </form>
  );
}

function WifiDetails({ wifi }: { wifi: Wifi }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number>();
  useEffect(() => () => window.clearTimeout(timer.current), []);

  if (!wifi) {
    return <p className="mt-4 text-[0.9375rem] leading-relaxed text-ink">Please ask our staff for the Wi-Fi details.</p>;
  }

  async function copy() {
    if (!wifi) return;
    let ok = false;
    try {
      await navigator.clipboard.writeText(wifi.password);
      ok = true;
    } catch {
      // Older browsers / insecure context: copy through a temporary text field.
      const ta = document.createElement("textarea");
      ta.value = wifi.password;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try { ok = document.execCommand("copy"); } catch { ok = false; }
      ta.remove();
    }
    if (ok) {
      setCopied(true);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopied(false), 2500);
    }
  }

  return (
    <div className="mt-5 motion-safe:animate-fade-up">
      <p className="text-sm text-muted">Network</p>
      <p className="mt-0.5 break-all text-2xl font-semibold tracking-tight text-indigo-950">{wifi.name}</p>
      <button type="button" onClick={copy} className={`${btnPrimary} mt-6 w-full`}>
        {copied && (
          <svg className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.25" viewBox="0 0 24 24" aria-hidden>
            <path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1}
              className="motion-safe:animate-draw motion-safe:[animation-duration:260ms]" />
          </svg>
        )}
        {copied ? "Copied" : "Copy password"}
      </button>
      <p aria-live="polite" className="sr-only">{copied ? "Password copied" : ""}</p>
      <p className="mt-4 text-[0.9375rem] leading-relaxed text-muted">
        Open Wi-Fi settings, choose the network and paste.
      </p>
    </div>
  );
}
