"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AlertCircle, Loader2, Eye, EyeOff } from "lucide-react";
import { Button, Input, Label } from "@/components/ui";

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function performLogin(targetEmail: string, targetPass: string) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: targetEmail.trim().toLowerCase(), password: targetPass }),
      });
      const body = await res.json();
      if (!res.ok) {
        setError(body?.error ?? "Invalid email or password. Please try again.");
        return;
      }
      const u = body.user;
      if (u.role === "COORDINATOR" && u.evaluatorAssigned) {
        router.push("/coordinator/dashboard");
      } else {
        router.push("/my-submission");
      }
      router.refresh();
    } catch {
      setError("Network connection error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    await performLogin(email, password);
  }

  return (
    <div className="space-y-4">
      {error && (
        <div className="flex items-center gap-2 rounded-md border border-red-200 bg-red-50 p-2.5 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <div className="space-y-1.5 text-left">
          <Label htmlFor="email">Registered Email</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="student@srmist.edu.in"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <div className="space-y-1.5 text-left">
          <div className="flex items-center justify-between">
            <Label htmlFor="password">Password</Label>
            <Link
              href="/forgot-password"
              className="text-[11px] font-medium text-emerald-700 hover:underline dark:text-emerald-400"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <Input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="pr-9"
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>

        <Button type="submit" disabled={busy} className="w-full">
          {busy ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              <span>Signing in…</span>
            </>
          ) : (
            <span>Sign in</span>
          )}
        </Button>

        <div className="border-t border-border pt-3 text-center text-xs text-muted-foreground">
          <span>New student? </span>
          <Link
            href="/student/submit"
            className="font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
          >
            Create profile
          </Link>
        </div>
      </form>

      {/* Quick Demo Access */}
      <details className="rounded-md border border-border bg-muted/40 p-3 text-left text-xs">
        <summary className="cursor-pointer font-medium text-muted-foreground hover:text-foreground">
          Demo Accounts (Testing)
        </summary>
        <div className="mt-2.5 grid gap-2 border-t border-border pt-2.5">
          <button
            type="button"
            onClick={() => {
              setEmail("coordinator@srmist.edu.in");
              setPassword("evaluator123");
              performLogin("coordinator@srmist.edu.in", "evaluator123");
            }}
            disabled={busy}
            className="flex items-center justify-between rounded-md border border-border bg-card p-2.5 text-left transition-colors hover:bg-muted"
          >
            <div>
              <p className="text-xs font-semibold text-foreground">Dr. Ramesh (Coordinator)</p>
              <p className="text-[11px] text-muted-foreground">coordinator@srmist.edu.in</p>
            </div>
            <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
              Sign in &rarr;
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setEmail("student@srmist.edu.in");
              setPassword("student123");
              performLogin("student@srmist.edu.in", "student123");
            }}
            disabled={busy}
            className="flex items-center justify-between rounded-md border border-border bg-card p-2.5 text-left transition-colors hover:bg-muted"
          >
            <div>
              <p className="text-xs font-semibold text-foreground">Arjun Kumar (Student)</p>
              <p className="text-[11px] text-muted-foreground">student@srmist.edu.in</p>
            </div>
            <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
              Sign in &rarr;
            </span>
          </button>
        </div>
      </details>
    </div>
  );
}
