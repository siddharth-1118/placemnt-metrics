import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ChevronDown, ShieldCheck, UserRoundCheck, Users } from "lucide-react";
import { SelfResetForm } from "@/components/auth/self-reset-form";
import { ForgotPasswordForm } from "@/components/auth/forgot-form";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui";

export const metadata: Metadata = {
  title: "Password Recovery · Placement Metrics",
  description: "Instant self-verification reset or coordinator issuance for account recovery.",
};

export default function ForgotPasswordPage() {
  return (
    <div className="mx-auto flex min-h-[calc(100vh-14rem)] w-full max-w-md flex-col justify-center px-4 py-12 sm:px-6">
      <div className="mb-4">
        <Link
          href="/login"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to sign in</span>
        </Link>
      </div>

      {/* Primary path: instant self-reset */}
      <Card>
        <CardHeader>
          <div className="flex h-9 w-9 items-center justify-center rounded-md bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400">
            <UserRoundCheck className="h-4 w-4" />
          </div>
          <CardTitle className="pt-2 text-base">Instant Self-Verification Reset</CardTitle>
          <CardDescription>
            Verify your identity using your submitted 10th %, 12th %, and CGPA to set a new password immediately.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <SelfResetForm />
        </CardContent>
      </Card>

      {/* Fallback: coordinator-issued reset */}
      <details className="group mt-4">
        <summary className="flex cursor-pointer list-none items-center gap-3 rounded-lg border border-border bg-card p-3.5 text-xs font-medium text-foreground shadow-card transition-colors hover:bg-muted/50">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
            <Users className="h-4 w-4" />
          </span>
          <span className="flex-1">
            Cannot recall your exact marks?
            <span className="block text-[11px] font-normal text-muted-foreground">
              Request a manual reset from your placement coordinator
            </span>
          </span>
          <ChevronDown className="h-4 w-4 text-muted-foreground transition-transform group-open:rotate-180" />
        </summary>
        <Card className="mt-2">
          <CardContent className="pt-5">
            <ForgotPasswordForm />
          </CardContent>
        </Card>
      </details>

      <div className="mt-4 rounded-lg border border-border bg-muted/40 p-3.5 text-[11px] leading-relaxed text-muted-foreground">
        <p className="mb-1 flex items-center gap-1.5 font-semibold text-foreground">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" />
          Identity Verification Notice
        </p>
        Submitted percentages are checked against encrypted profile records. Failed attempts are
        rate-limited and logged for coordinator review.
      </div>
    </div>
  );
}
