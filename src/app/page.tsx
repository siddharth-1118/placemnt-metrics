"use client";

import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  GraduationCap,
  LogIn,
  UserPlus,
} from "lucide-react";
import { SRM_OFFICIAL_METRICS } from "@/lib/types";
import { ContributorsSection } from "@/components/contributors-section";
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui";

export default function HomePage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      {/* Hero Header */}
      <div className="mx-auto max-w-2xl text-center">
        <Badge variant="outline" className="gap-1.5 px-3 py-1 text-xs font-medium">
          <GraduationCap className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" />
          <span>SRM School of Computing · Batches 2022–2026 &amp; 2023–2027</span>
        </Badge>

        <h1 className="mt-4 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          Placement Metrics Portal
        </h1>

        <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
          Standardized placement readiness evaluation across 13 verified academic, coding,
          project, and internship criteria totaling 100 marks.
        </p>
      </div>

      {/* Primary Entry Actions */}
      <div className="mx-auto mt-8 grid max-w-2xl gap-4 sm:grid-cols-2">
        <Card className="flex flex-col justify-between transition-colors hover:border-emerald-300 dark:hover:border-emerald-800">
          <CardHeader>
            <div className="flex h-9 w-9 items-center justify-center rounded-md bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400">
              <LogIn className="h-4 w-4" />
            </div>
            <CardTitle className="pt-2 text-base">Student &amp; Coordinator Sign In</CardTitle>
            <CardDescription>
              View your placement score, upload verification proofs, or manage batch evaluations.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-2">
            <Link href="/login">
              <Button className="w-full justify-center gap-1.5">
                <span>Sign in to Portal</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </CardContent>
        </Card>

        <Card className="flex flex-col justify-between transition-colors hover:border-emerald-300 dark:hover:border-emerald-800">
          <CardHeader>
            <div className="flex h-9 w-9 items-center justify-center rounded-md bg-muted text-foreground">
              <UserPlus className="h-4 w-4" />
            </div>
            <CardTitle className="pt-2 text-base">New Student Registration</CardTitle>
            <CardDescription>
              Submit your academic marks and coding handles to initialize your placement matrix profile.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-2">
            <Link href="/student/submit">
              <Button variant="outline" className="w-full justify-center gap-1.5">
                <span>Register Profile</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>

      {/* Official 100-Mark Matrix Table */}
      <Card id="matrix" className="mt-14 scroll-mt-20 overflow-hidden">
        <CardHeader className="flex flex-col gap-1 border-b border-border sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="text-base">Placement Matrix Evaluation Rubric</CardTitle>
            <CardDescription>
              13 official assessment criteria totaling 100 marks for School of Computing cohorts.
            </CardDescription>
          </div>
          <Badge variant="success" className="w-fit">
            <CheckCircle2 className="h-3 w-3" />
            <span>100 Marks Total</span>
          </Badge>
        </CardHeader>

        <div className="overflow-x-auto">
          <table className="portal-table">
            <thead>
              <tr>
                <th className="w-12">#</th>
                <th className="min-w-[200px]">Evaluation Criterion</th>
                <th className="w-24 text-center">Max Marks</th>
                <th>Scoring Split-Up</th>
              </tr>
            </thead>
            <tbody>
              {SRM_OFFICIAL_METRICS.map((metric, idx) => (
                <tr key={metric.id}>
                  <td className="tnum font-medium text-muted-foreground">{idx + 1}</td>
                  <td className="font-semibold text-foreground">{metric.name}</td>
                  <td className="tnum text-center font-semibold text-emerald-700 dark:text-emerald-400">
                    {metric.allottedMarks} M
                  </td>
                  <td className="text-muted-foreground">{metric.splitUp}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t border-border bg-muted/40 font-semibold">
                <td colSpan={2} className="px-4 py-3 text-xs text-foreground">
                  Total Placement Matrix Score
                </td>
                <td className="tnum px-4 py-3 text-center text-xs font-bold text-emerald-700 dark:text-emerald-400">
                  100.0 M
                </td>
                <td className="px-4 py-3 text-xs font-normal text-muted-foreground">
                  Calculated across verified academic, coding, project, and internship records
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </Card>

      {/* Contributors */}
      <section id="contributors" className="mt-14 scroll-mt-20">
        <ContributorsSection />
      </section>
    </div>
  );
}
