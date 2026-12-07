"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  UserRound,
} from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Label,
} from "@/components/ui";
import type { StudentDto } from "@/lib/types";

type FieldErrors = Record<string, string>;

const initialForm = {
  registerNumber: "",
  fullName: "",
  email: "",
  facultyAdvisor: "",
  tenthPercent: "",
  twelfthPercent: "",
  cgpa: "",
  githubUrl: "",
  leetcodeUrl: "",
  password: "",
  confirmPassword: "",
};

export function SubmitForm() {
  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{ student: StudentDto; message: string } | null>(null);
  const [topError, setTopError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [sessionInfo, setSessionInfo] = useState<{
    fullName: string;
    email: string;
    role: string;
    evaluatorAssigned: boolean;
  } | null>(null);

  useEffect(() => {
    fetch("/api/auth/login")
      .then((r) => r.json())
      .then((b) => {
        if (b?.user) {
          setSessionInfo({
            fullName: b.user.fullName,
            email: b.user.email,
            role: b.user.role,
            evaluatorAssigned: b.user.evaluatorAssigned,
          });
          setForm((f) => ({
            ...f,
            fullName: f.fullName || b.user.fullName,
            email: b.user.email,
          }));
        }
      })
      .catch(() => undefined);

    // Pre-populate existing submission when signed in
    fetch("/api/me/submission")
      .then((r) => (r.ok ? r.json() : null))
      .then((b) => {
        if (b?.student) {
          const s = b.student as StudentDto;
          setForm((f) => ({
            ...f,
            registerNumber: s.registerNumber || f.registerNumber,
            fullName: s.fullName || f.fullName,
            email: s.email || f.email,
            facultyAdvisor: s.facultyAdvisor ?? "",
            tenthPercent: s.tenthPercent > 0 ? String(s.tenthPercent) : "",
            twelfthPercent: s.twelfthPercent > 0 ? String(s.twelfthPercent) : "",
            cgpa: s.cgpa > 0 ? String(s.cgpa) : "",
            githubUrl: s.githubUrl ?? "",
            leetcodeUrl: s.leetcodeUrl ?? "",
          }));
        }
      })
      .catch(() => undefined);
  }, []);

  function set(field: keyof typeof form) {
    return (e: React.ChangeEvent<HTMLInputElement>) => {
      setForm((f) => ({ ...f, [field]: e.target.value }));
      setErrors((er) => ({ ...er, [field]: "" }));
    };
  }

  const estAcademicScore = useMemo(() => {
    const tenth = Number(form.tenthPercent);
    const twelfth = Number(form.twelfthPercent);
    const cgpa = Number(form.cgpa);

    let score = 0;
    if (form.tenthPercent !== "" && !isNaN(tenth) && tenth >= 0 && tenth <= 100) {
      if (tenth >= 96) score += 2.5;
      else if (tenth >= 91) score += 2.0;
      else if (tenth >= 86) score += 1.5;
      else if (tenth >= 75) score += 1.0;
      else score += 0.5;
    }

    if (form.twelfthPercent !== "" && !isNaN(twelfth) && twelfth >= 0 && twelfth <= 100) {
      if (twelfth >= 96) score += 2.5;
      else if (twelfth >= 91) score += 2.0;
      else if (twelfth >= 86) score += 1.5;
      else if (twelfth >= 75) score += 1.0;
      else score += 0.5;
    }

    if (form.cgpa !== "" && !isNaN(cgpa) && cgpa >= 0 && cgpa <= 10) {
      if (cgpa > 9.5) score += 5.0;
      else if (cgpa >= 9.1) score += 4.0;
      else if (cgpa >= 8.6) score += 3.0;
      else if (cgpa >= 7.5) score += 2.0;
      else score += 1.0;
    }

    return Math.min(10.0, Math.round(score * 10) / 10);
  }, [form.tenthPercent, form.twelfthPercent, form.cgpa]);

  function validate(): boolean {
    const errs: FieldErrors = {};
    if (!form.registerNumber.trim()) errs.registerNumber = "Register number is required";
    if (!form.fullName.trim()) errs.fullName = "Full name is required";
    if (!form.email.trim()) errs.email = "Email is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()))
      errs.email = "Enter a valid email address";

    const tenth = Number(form.tenthPercent);
    if (!form.tenthPercent || isNaN(tenth) || tenth < 0 || tenth > 100)
      errs.tenthPercent = "Enter a valid 10th percentage (0–100)";

    const twelfth = Number(form.twelfthPercent);
    if (!form.twelfthPercent || isNaN(twelfth) || twelfth < 0 || twelfth > 100)
      errs.twelfthPercent = "Enter a valid 12th percentage (0–100)";

    const cgpa = Number(form.cgpa);
    if (!form.cgpa || isNaN(cgpa) || cgpa < 0 || cgpa > 10)
      errs.cgpa = "Enter a valid CGPA (0.00–10.00)";

    if (form.password) {
      if (form.password.length < 8) errs.password = "Password must be at least 8 characters";
      if (form.password !== form.confirmPassword)
        errs.confirmPassword = "Passwords do not match";
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setTopError(null);
    if (!validate()) {
      setTopError("Please review and fix the highlighted fields below.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/students", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          registerNumber: form.registerNumber.trim().toUpperCase(),
          fullName: form.fullName.trim(),
          email: form.email.trim().toLowerCase(),
          facultyAdvisor: form.facultyAdvisor.trim() || undefined,
          tenthPercent: Number(form.tenthPercent),
          twelfthPercent: Number(form.twelfthPercent),
          cgpa: Number(form.cgpa),
          githubUrl: form.githubUrl.trim() || undefined,
          leetcodeUrl: form.leetcodeUrl.trim() || undefined,
          password: form.password || undefined,
        }),
      });

      const body = await res.json();
      if (!res.ok) {
        if (body?.fieldErrors) setErrors(body.fieldErrors);
        setTopError(body?.error ?? "Registration submission failed.");
        return;
      }

      setResult({ student: body.student, message: body.message });
    } catch {
      setTopError("Network connection error. Could not submit profile.");
    } finally {
      setSubmitting(false);
    }
  }

  if (result) {
    return (
      <Card>
        <CardContent className="space-y-5 p-6 text-center sm:p-8">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-foreground">
              Profile Submitted Successfully
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Your academic marks and coding profiles have been saved and scored.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 rounded-lg border border-border bg-muted/30 p-4 text-left text-xs sm:grid-cols-4">
            <div>
              <span className="text-muted-foreground">Register Number</span>
              <p className="mt-0.5 font-mono font-semibold text-foreground">
                {result.student.registerNumber}
              </p>
            </div>
            <div>
              <span className="text-muted-foreground">Degree CGPA</span>
              <p className="tnum mt-0.5 font-semibold text-foreground">
                {result.student.cgpa.toFixed(2)} / 10
              </p>
            </div>
            <div>
              <span className="text-muted-foreground">Academic Score</span>
              <p className="tnum mt-0.5 font-semibold text-emerald-700 dark:text-emerald-400">
                {result.student.scores.academic.toFixed(1)} / 10.0 M
              </p>
            </div>
            <div>
              <span className="text-muted-foreground">Status</span>
              <p className="mt-0.5 font-semibold text-amber-700 dark:text-amber-400">
                {result.student.status}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <Link href="/my-submission">
              <Button className="gap-1.5">
                <span>Open Student Dashboard</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
            <Button
              variant="outline"
              onClick={() => {
                setResult(null);
              }}
            >
              Edit Details
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5 text-left" noValidate>
      {topError && (
        <div className="flex items-center gap-2 rounded-md border border-red-200 bg-red-50 p-3 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{topError}</span>
        </div>
      )}

      {sessionInfo && (
        <div className="flex items-center gap-2 rounded-md border border-border bg-muted/40 p-3 text-xs text-foreground">
          <UserRound className="h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
          <span>
            Signed in as <strong>{sessionInfo.fullName}</strong> ({sessionInfo.email}).
          </span>
        </div>
      )}

      {/* 1. Student Identity */}
      <Card>
        <CardHeader className="border-b border-border">
          <CardTitle>1. Student Identity</CardTitle>
          <CardDescription>
            Official university enrollment details. Fields marked with * are required.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 pt-5 sm:grid-cols-2">
          <Field label="Register Number *" error={errors.registerNumber}>
            <Input
              placeholder="RA2211003010001"
              value={form.registerNumber}
              onChange={set("registerNumber")}
              className="font-mono uppercase"
            />
          </Field>

          <Field label="Full Name *" error={errors.fullName}>
            <Input
              placeholder="Arjun Kumar"
              value={form.fullName}
              onChange={set("fullName")}
            />
          </Field>

          <Field label="SRM Student Email *" error={errors.email}>
            <Input
              type="email"
              placeholder="you@srmist.edu.in"
              value={form.email}
              onChange={set("email")}
              readOnly={!!sessionInfo}
              className={sessionInfo ? "cursor-not-allowed opacity-75" : ""}
            />
          </Field>

          <Field label="Faculty Advisor" error={errors.facultyAdvisor} hint="Optional">
            <Input
              placeholder="Dr. Priya Sharma"
              value={form.facultyAdvisor}
              onChange={set("facultyAdvisor")}
            />
          </Field>
        </CardContent>
      </Card>

      {/* 2. Academic Records */}
      <Card>
        <CardHeader className="flex flex-col justify-between gap-2 border-b border-border sm:flex-row sm:items-center">
          <div>
            <CardTitle>2. Academic Records</CardTitle>
            <CardDescription>
              Evaluated against the 10-mark academic component of the rubric.
            </CardDescription>
          </div>
          <Badge variant="success" className="tnum w-fit">
            Estimated Score: {estAcademicScore.toFixed(1)} / 10.0 M
          </Badge>
        </CardHeader>
        <CardContent className="grid gap-4 pt-5 sm:grid-cols-3">
          <Field
            label="10th Percentage (%) *"
            error={errors.tenthPercent}
            hint="≥96: 2.5 · 91–95: 2.0 · 86–90: 1.5"
          >
            <Input
              type="number"
              step="0.01"
              min={0}
              max={100}
              placeholder="95.0"
              value={form.tenthPercent}
              onChange={set("tenthPercent")}
            />
          </Field>

          <Field
            label="12th Percentage (%) *"
            error={errors.twelfthPercent}
            hint="≥96: 2.5 · 91–95: 2.0 · 86–90: 1.5"
          >
            <Input
              type="number"
              step="0.01"
              min={0}
              max={100}
              placeholder="94.0"
              value={form.twelfthPercent}
              onChange={set("twelfthPercent")}
            />
          </Field>

          <Field
            label="Current CGPA *"
            error={errors.cgpa}
            hint=">9.5: 5.0 · 9.1–9.5: 4.0 · 8.6–9.0: 3.0"
          >
            <Input
              type="number"
              step="0.01"
              min={0}
              max={10}
              placeholder="9.20"
              value={form.cgpa}
              onChange={set("cgpa")}
            />
          </Field>
        </CardContent>
      </Card>

      {/* 3. Coding Profiles */}
      <Card>
        <CardHeader className="border-b border-border">
          <CardTitle>3. Coding Profiles (Optional)</CardTitle>
          <CardDescription>
            Public GitHub and LeetCode profiles are automatically fetched for coding metrics.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 pt-5 sm:grid-cols-2">
          <Field
            label="GitHub Profile URL"
            error={errors.githubUrl}
            hint="https://github.com/username"
          >
            <Input
              placeholder="https://github.com/your-username"
              value={form.githubUrl}
              onChange={set("githubUrl")}
              className="font-mono"
            />
          </Field>

          <Field
            label="LeetCode Profile URL"
            error={errors.leetcodeUrl}
            hint="https://leetcode.com/u/username"
          >
            <Input
              placeholder="https://leetcode.com/u/your-username"
              value={form.leetcodeUrl}
              onChange={set("leetcodeUrl")}
              className="font-mono"
            />
          </Field>
        </CardContent>
      </Card>

      {/* 4. Portal Password (only when not signed in) */}
      {!sessionInfo && (
        <Card>
          <CardHeader className="border-b border-border">
            <CardTitle>4. Account Password</CardTitle>
            <CardDescription>
              Set a password so you can sign in later to upload marksheets and certificates.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 pt-5 sm:grid-cols-2">
            <Field label="Password" error={errors.password} hint="At least 8 characters">
              <div className="relative">
                <Input
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="Minimum 8 characters"
                  value={form.password}
                  onChange={set("password")}
                  className="pr-9"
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
            </Field>

            <Field
              label="Confirm Password"
              error={errors.confirmPassword}
              hint="Re-enter your password"
            >
              <Input
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="Re-enter password"
                value={form.confirmPassword}
                onChange={set("confirmPassword")}
              />
            </Field>
          </CardContent>
        </Card>
      )}

      {/* Submit */}
      <Card>
        <CardContent className="space-y-3 pt-5">
          <Button type="submit" disabled={submitting} className="w-full h-10">
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Submitting &amp; Calculating Score…</span>
              </>
            ) : (
              <span>{sessionInfo ? "Save Profile Changes" : "Submit Profile & Calculate Score"}</span>
            )}
          </Button>
          {!sessionInfo && (
            <p className="text-center text-xs text-muted-foreground">
              Already registered?{" "}
              <Link
                href="/login"
                className="font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
              >
                Sign in
              </Link>
            </p>
          )}
        </CardContent>
      </Card>
    </form>
  );
}

function Field({
  label,
  error,
  hint,
  children,
}: {
  label: string;
  error?: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      {children}
      {error ? (
        <p className="text-[11px] font-medium text-red-600 dark:text-red-400">{error}</p>
      ) : hint ? (
        <p className="text-[11px] text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  );
}
