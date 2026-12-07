import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, GraduationCap } from "lucide-react";
import { LoginForm } from "@/components/auth/login-form";
import { Card, CardContent } from "@/components/ui";

export const metadata: Metadata = {
  title: "Sign In · Placement Metrics",
  description: "Sign in to access your student placement score or coordinator evaluation dashboard.",
};

export default function LoginPage() {
  return (
    <div className="mx-auto flex min-h-[calc(100vh-14rem)] max-w-md flex-col justify-center px-4 py-12 sm:px-6">
      <div className="mb-4">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to overview</span>
        </Link>
      </div>

      <Card>
        <CardContent className="p-6 sm:p-7">
          <div className="text-center">
            <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-md bg-emerald-700 text-white dark:bg-emerald-600">
              <GraduationCap className="h-5 w-5" />
            </div>
            <h1 className="text-lg font-semibold tracking-tight text-foreground">
              Sign in to Placement Metrics
            </h1>
            <p className="mt-1 text-xs text-muted-foreground">
              SRM School of Computing · Student &amp; Coordinator Portal
            </p>
          </div>

          <div className="mt-6">
            <LoginForm />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
