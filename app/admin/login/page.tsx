"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { admin } from "@/lib/adminUi";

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
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    setLoading(false);
    if (!res.ok) return setError(data.message);
    router.push("/admin");
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-100 p-4 font-admin text-black">
      <form onSubmit={submit} className={`${admin.card} w-full max-w-sm p-6`}>
        <h1 className="text-xl font-bold">Indigo Staff Login</h1>
        {error && <div className="mt-4 rounded-md border border-red-300 bg-red-50 p-3 text-sm font-semibold text-red-800">{error}</div>}
        <label htmlFor="email" className="mt-5 block text-sm font-semibold">Email</label>
        <input id="email" type="email" autoComplete="username" value={email} onChange={e => setEmail(e.target.value)} className={`${admin.input} mt-1 w-full`} required />
        <label htmlFor="password" className="mt-4 block text-sm font-semibold">Password</label>
        <input id="password" type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} className={`${admin.input} mt-1 w-full`} required />
        <button disabled={loading} className={`${admin.btn} mt-6 w-full py-2.5`}>
          {loading ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </main>
  );
}
