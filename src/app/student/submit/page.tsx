import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, GraduationCap } from "lucide-react";
import { SubmitForm } from "@/components/student/submit-form";
import { Badge } from "@/components/ui";

export const metadata: Metadata = {
  title: "Student Profile & Registration · Placement Metrics",
  description: "Submit or update your academic marks and coding profiles.",
};

export default function StudentSubmitPage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6">
      <div className="mb-4">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Overview</span>
        </Link>
      </div>

      <div className="border-b border-border pb-4">
        <Badge variant="outline" className="gap-1.5">
          <GraduationCap className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" />
          <span>SRM School of Computing · Student Registration</span>
        </Badge>
        <h1 className="mt-2.5 text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
          Student Profile &amp; Academic Submission
        </h1>
        <p className="mt-1 text-xs text-muted-foreground">
          Enter your university details, academic marks, and coding profiles to calculate your placement score.
        </p>
      </div>

      <div className="mt-5">
        <SubmitForm />
      </div>
    </div>
  );
}
