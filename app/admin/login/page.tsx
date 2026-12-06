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
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    setLoading(false);
    if (!res.ok) return setError(data.message);
    router.push("/admin");
  }

  return (
    <main className="min-h-screen bg-signature-gradient flex items-center justify-center p-4">
      <form onSubmit={submit} className="bg-surface rounded-card shadow-soft p-8 w-full max-w-sm">
        <h1 className="font-display text-3xl text-indigo-950 mb-6">Staff Login</h1>
        {error && <div className="bg-red-50 text-red-600 p-3 rounded-input mb-4 text-sm">{error}</div>}
        <input type="email" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} className="w-full border border-line rounded-input p-3 mb-3 outline-none focus:ring-2 focus:ring-indigo-500" required />
        <input type="password" placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} className="w-full border border-line rounded-input p-3 mb-6 outline-none focus:ring-2 focus:ring-indigo-500" required />
        <button disabled={loading} className="w-full bg-indigo-500 text-white py-3 rounded-input font-medium hover:bg-indigo-600 disabled:opacity-50">
          {loading ? "Signing in..." : "Sign In"}
        </button>
      </form>
    </main>
  );
}