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
    <main className="flex min-h-screen items-center justify-center bg-signature-gradient p-4 font-admin">
      <form onSubmit={submit} className="w-full max-w-sm rounded-card bg-surface p-8 shadow-soft">
        <h1 className="mb-6 text-3xl font-bold text-indigo-950">Staff Login</h1>
        {error && <div className="mb-4 rounded-input bg-red-50 p-3 text-sm font-semibold text-red-700">{error}</div>}
        <input type="email" placeholder="Email" autoComplete="username" autoCapitalize="none" spellCheck={false} value={email} onChange={e => setEmail(e.target.value)} className="mb-3 w-full rounded-input border border-gray-300 p-3 font-medium text-gray-950 outline-none placeholder:text-gray-600 focus:ring-2 focus:ring-indigo-500" required />
        <input type="password" placeholder="Password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} className="mb-6 w-full rounded-input border border-gray-300 p-3 font-medium text-gray-950 outline-none placeholder:text-gray-600 focus:ring-2 focus:ring-indigo-500" required />
        <button disabled={loading} className="w-full rounded-input bg-indigo-500 py-3 font-semibold text-white hover:bg-indigo-900 disabled:opacity-50">
          {loading ? "Signing in..." : "Sign In"}
        </button>
      </form>
    </main>
  );
}
