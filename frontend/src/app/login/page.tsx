"use client";

import { useState } from "react";
import { LockKeyhole, UserRound } from "lucide-react";
import { Button, Card } from "@/components/UI";

export default function LoginPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000"}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ username, password }),
      });
      const body = await response.json();
      if (!response.ok) {
        setError(body.message || "Login failed");
        return;
      }
      window.location.href = "/";
    } catch {
      setError("Unable to connect to the server");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-[#F5F7FA] p-4">
      <Card className="w-full max-w-md p-7">
        <div className="mb-6 text-center">
          <div className="mx-auto grid h-12 w-12 place-items-center rounded-lg bg-[#2457A7] text-sm font-bold text-white">ALCI</div>
          <h1 className="mt-4 text-2xl font-bold text-[#202B3C]">ALCI Connect</h1>
          <p className="mt-1 text-sm text-[#8491A3]">Administrator sign in</p>
        </div>
        <form onSubmit={submit} className="space-y-4">
          <label className="block text-sm font-medium">Username<div className="relative mt-1.5"><UserRound className="absolute left-3 top-2.5 text-[#8491A3]" size={17}/><input value={username} onChange={(event)=>setUsername(event.target.value)} className="h-10 w-full rounded-lg border border-slate-200 pl-10 pr-3 outline-none focus:border-[#2457A7]" autoComplete="username"/></div></label>
          <label className="block text-sm font-medium">Password<div className="relative mt-1.5"><LockKeyhole className="absolute left-3 top-2.5 text-[#8491A3]" size={17}/><input type="password" value={password} onChange={(event)=>setPassword(event.target.value)} className="h-10 w-full rounded-lg border border-slate-200 pl-10 pr-3 outline-none focus:border-[#2457A7]" autoComplete="current-password"/></div></label>
          {error && <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}
          <Button type="submit" className="w-full" onClick={() => undefined}>{loading ? "Signing in..." : "Sign in"}</Button>
        </form>
      </Card>
    </main>
  );
}
