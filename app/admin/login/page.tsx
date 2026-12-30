"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import Notice from "@/components/admin/Notice";
import { admin } from "@/lib/adminUi";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Sent here by lib/staffFetch.ts.
  const [expired, setExpired] = useState(false);
  useEffect(() => setExpired(new URLSearchParams(window.location.search).has("expired")), []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return setError(data.message || "Couldn't sign in. Please try again.");
      router.push("/admin");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className={`${admin.ringDark} flex min-h-dvh items-center justify-center bg-night px-6 py-10 font-admin`}>
      <form onSubmit={submit} className="w-full max-w-sm">
        <Image src="/images/logo-white.svg" alt="Indigo by Fortys" width={76} height={171} priority className="mx-auto" />
        <h1 className="mt-10 text-[2rem] font-bold leading-tight tracking-tight text-white">Staff sign-in</h1>
        {expired && !error && <Notice tone="warn" className="mt-5">Your login has expired. Please sign in again.</Notice>}
        <label htmlFor="login-email" className="mt-6 block text-sm font-semibold text-plaster">Email</label>
        <input id="login-email" type="email" autoComplete="username" autoCapitalize="none" spellCheck={false} value={email} onChange={e => setEmail(e.target.value)} className={`${admin.input} mt-2 w-full`} required />
        <label htmlFor="login-password" className="mt-5 block text-sm font-semibold text-plaster">Password</label>
        <input id="login-password" type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} className={`${admin.input} mt-2 w-full`} required />
        {error && <Notice tone="bad" role="alert" className="mt-5">{error}</Notice>}
        <button disabled={loading} className={`${admin.btnOnDark} mt-7 w-full`}>
          {loading ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </main>
  );
}
