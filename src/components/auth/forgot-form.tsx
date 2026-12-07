"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, KeyRound, Loader2 } from "lucide-react";
import { Button, Input, Label } from "@/components/ui";

export function ForgotPasswordForm() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [registerNumber, setRegisterNumber] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  async function onRequestReset(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/forgot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, email, registerNumber }),
      });
      const body = await res.json();
      if (!res.ok) {
        const fe = body?.fieldErrors;
        setError(fe ? (Object.values(fe)[0] as string) : body?.error ?? "Could not send request");
        return;
      }
      setSent(true);
    } catch {
      setError("Network error — please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (sent) {
    return (
      <div className="space-y-3 py-3 text-center">
        <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400">
          <KeyRound className="h-5 w-5" />
        </div>
        <p className="text-sm font-semibold text-foreground">Request submitted</p>
        <p className="mx-auto max-w-sm text-xs leading-relaxed text-muted-foreground">
          Your coordinator has been notified. Once approved, sign in using your email and any
          new password you choose.
        </p>
        <Button variant="outline" className="w-full" onClick={() => router.push("/login")}>
          Back to sign in
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={onRequestReset} className="space-y-3.5" noValidate>
      {error && (
        <div className="flex items-center gap-2 rounded-md border border-red-200 bg-red-50 p-2.5 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      <div className="space-y-1.5">
        <Label htmlFor="fp-name">Full Name *</Label>
        <Input
          id="fp-name"
          placeholder="As submitted in your profile"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          required
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="fp-email">Registered Email *</Label>
        <Input
          id="fp-email"
          type="email"
          autoComplete="email"
          placeholder="you@srmist.edu.in"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="fp-reg">Register Number *</Label>
        <Input
          id="fp-reg"
          placeholder="RA2211003010001"
          className="font-mono uppercase"
          value={registerNumber}
          onChange={(e) => setRegisterNumber(e.target.value)}
          required
        />
      </div>
      <Button type="submit" className="w-full" disabled={busy}>
        {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <KeyRound className="h-3.5 w-3.5" />}
        <span>Send Reset Request</span>
      </Button>
    </form>
  );
}
