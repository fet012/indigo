"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: email.trim(), password }),
    });
    const data = await res.json().catch(() => ({}));
    setLoading(false);
    if (!res.ok) return setError(data.message || "Couldn't sign in. Please try again.");
    router.push("/admin");
  }

  return (
    <main className="flex min-h-dvh items-center justify-center bg-night p-4 font-admin">
      <form onSubmit={submit} className="w-full max-w-sm rounded-2xl bg-surface p-7 sm:p-8 motion-safe:animate-fade-up">
        <h1 className="text-2xl font-bold text-indigo-950">Staff Login</h1>
        <p className="mb-6 mt-1 text-sm font-medium text-gray-700">Indigo by Fortys</p>
        {error && <div role="alert" className="motion-safe:animate-fade-in mb-4 rounded-input bg-red-50 p-3 text-sm font-semibold text-red-700">{error}</div>}
        <label htmlFor="login-email" className="mb-1.5 block text-sm font-semibold text-gray-950">Email</label>
        <input id="login-email" type="email" autoComplete="username" autoCapitalize="none" spellCheck={false} value={email} onChange={e => setEmail(e.target.value)} className="mb-4 w-full rounded-lg border border-gray-400 p-3 font-medium text-gray-950 outline-none transition-shadow focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/25" required />
        <label htmlFor="login-password" className="mb-1.5 block text-sm font-semibold text-gray-950">Password</label>
        <input id="login-password" type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} className="mb-6 w-full rounded-lg border border-gray-400 p-3 font-medium text-gray-950 outline-none transition-shadow focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/25" required />
        <button disabled={loading} className="min-h-[48px] w-full rounded-lg bg-indigo-500 font-semibold text-white transition-[background-color,transform] duration-150 hover:bg-indigo-900 active:scale-[0.98] disabled:opacity-60">
          {loading ? "Signing in…" : "Sign In"}
        </button>
      </form>
    </main>
  );
}
