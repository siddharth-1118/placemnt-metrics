"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, Check, KeyRound, Loader2, UserRoundSearch, X } from "lucide-react";
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, CardDescription, Input, Label } from "@/components/ui";

interface ResetRequestDto {
  id: string;
  fullName: string;
  email: string;
  registerNumber: string;
  status: string;
  note: string | null;
  createdAt: string;
  resolvedAt: string | null;
  matchesAccount: boolean;
  accountName: string | null;
  awaitingClaim: boolean;
}

export function ResetRequestsPanel() {
  const [requests, setRequests] = useState<ResetRequestDto[] | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [directEmail, setDirectEmail] = useState("");
  const [directBusy, setDirectBusy] = useState(false);
  const [directDone, setDirectDone] = useState<string | null>(null);
  const [directError, setDirectError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/forgot/manage", { cache: "no-store" });
      if (res.ok) {
        const b = await res.json();
        setRequests(b.requests ?? []);
      } else {
        setRequests([]);
      }
    } catch {
      setRequests([]);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function act(id: string, action: "approve" | "deny") {
    setError(null);
    const r = requests?.find((x) => x.id === id);
    if (
      action === "approve" &&
      !window.confirm(
        `Approve password reset for ${r?.fullName ?? "this student"}?\n\nTheir old password will be cleared. They then sign in with their email + any password they choose.`
      )
    ) {
      return;
    }
    setBusyId(id);
    try {
      const res = await fetch("/api/auth/forgot/manage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, action }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body?.error ?? "Action failed");
      await load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusyId(null);
    }
  }

  async function directApprove() {
    setDirectError(null);
    setDirectDone(null);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(directEmail.trim())) {
      setDirectError("Enter the student's registered email");
      return;
    }
    if (
      !window.confirm(
        `Clear the password for ${directEmail.trim()}?\n\nThey then sign in with their email + any password they choose.`
      )
    ) {
      return;
    }
    setDirectBusy(true);
    try {
      const res = await fetch("/api/auth/forgot/direct", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: directEmail.trim() }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body?.error ?? "Reset failed");
      setDirectDone(body.account.fullName);
      setDirectEmail("");
    } catch (e) {
      setDirectError((e as Error).message);
    } finally {
      setDirectBusy(false);
    }
  }

  if (requests === null) {
    return (
      <Card>
        <CardContent className="flex items-center gap-2 pt-5 text-xs text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin text-emerald-700 dark:text-emerald-400" />
          <span>Loading password reset requests…</span>
        </CardContent>
      </Card>
    );
  }

  const pending = requests.filter((r) => r.status === "PENDING");

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-2 border-b border-border">
        <div>
          <CardTitle className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
            <span>Password Reset Approvals</span>
          </CardTitle>
          <CardDescription className="mt-1">
            Approving clears the student&apos;s previous password so their next sign-in claims a new permanent password.
          </CardDescription>
        </div>
        {pending.length > 0 && <Badge variant="warning">{pending.length} pending</Badge>}
      </CardHeader>

      <CardContent className="space-y-4 pt-5">
        {error && (
          <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300">
            {error}
          </div>
        )}

        {/* Direct reset tool */}
        <div className="rounded-lg border border-border bg-muted/30 p-4">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
            <UserRoundSearch className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
            <span>Direct Account Reset</span>
          </p>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            Reset an account immediately for students who could not submit a request.
          </p>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <Input
              type="email"
              placeholder="student@srmist.edu.in"
              value={directEmail}
              onChange={(e) => setDirectEmail(e.target.value)}
              className="flex-1"
              aria-label="Account email"
            />
            <Button onClick={directApprove} disabled={directBusy} size="sm" className="shrink-0">
              {directBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <KeyRound className="h-3.5 w-3.5" />}
              <span>Approve Reset</span>
            </Button>
          </div>
          {directError && <p className="mt-2 text-xs text-red-600 dark:text-red-400">{directError}</p>}
          {directDone && (
            <p className="mt-2 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-300">
              Password cleared for <strong>{directDone}</strong> — they can now sign in with their email and choose a new password.
            </p>
          )}
        </div>

        <div className="space-y-2">
          <Label className="text-xs text-muted-foreground">
            Student Reset Requests &amp; Security Log
          </Label>

          {requests.length === 0 ? (
            <p className="py-4 text-center text-xs text-muted-foreground">
              No password reset requests recorded yet.
            </p>
          ) : (
            <ul className="space-y-2">
              {requests.map((r) => (
                <li
                  key={r.id}
                  className="rounded-md border border-border bg-card px-3.5 py-3 text-xs"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-foreground">{r.fullName}</span>
                    <span className="text-muted-foreground">{r.email}</span>
                    <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] text-foreground">
                      {r.registerNumber}
                    </span>
                    {!r.matchesAccount && r.status === "PENDING" && (
                      <Badge variant="destructive">
                        <AlertTriangle className="h-3 w-3" /> Details mismatch
                      </Badge>
                    )}
                    {r.status === "RESOLVED" && (
                      <Badge variant="success">
                        {r.note?.includes("self-reset") ? "Self-reset" : "Approved"}
                      </Badge>
                    )}
                    {r.status === "DENIED" && <Badge variant="destructive">Denied</Badge>}
                    {r.awaitingClaim && r.status === "RESOLVED" && (
                      <Badge variant="warning">Awaiting claim</Badge>
                    )}
                  </div>
                  {r.accountName && r.accountName !== r.fullName && (
                    <p className="mt-1 text-[11px] text-muted-foreground">
                      Account name: {r.accountName}
                    </p>
                  )}
                  {r.note && (
                    <p className="mt-1 text-[11px] text-muted-foreground">{r.note}</p>
                  )}
                  {r.status === "PENDING" && (
                    <div className="mt-2.5 flex gap-2">
                      <Button
                        size="sm"
                        disabled={busyId === r.id}
                        onClick={() => act(r.id, "approve")}
                      >
                        {busyId === r.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Check className="h-3.5 w-3.5" />
                        )}
                        <span>Approve</span>
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        disabled={busyId === r.id}
                        onClick={() => act(r.id, "deny")}
                      >
                        <X className="h-3.5 w-3.5" />
                        <span>Deny</span>
                      </Button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
