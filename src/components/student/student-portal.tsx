"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  GraduationCap,
  LayoutDashboard,
  TrendingUp,
  UserPen,
} from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  StatCard,
} from "@/components/ui";
import { ScrapeCards } from "@/components/dashboard/read-only-cards";
import { DocumentUploader } from "@/components/student/document-uploader";
import { LinkManager } from "@/components/student/link-manager";
import { NotificationBell } from "@/components/student/notifications";
import { ChangePasswordCard } from "@/components/student/change-password";
import { auditStudentDocuments } from "@/lib/categories";
import { SCORE_CAPS, type StudentDto } from "@/lib/types";

type StudentView = "overview" | "academics" | "documents" | "projects" | "coding" | "settings";

export function StudentPortal({
  student,
  isCoordinator,
}: {
  student: StudentDto;
  isCoordinator: boolean;
}) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const rawView = searchParams.get("view") || "overview";
  const view: StudentView = (
    ["overview", "academics", "documents", "projects", "coding", "settings"].includes(rawView)
      ? rawView
      : "overview"
  ) as StudentView;

  const isVerified = student.status === "VERIFIED";
  const docAudit = auditStudentDocuments(student.documents);

  const scoreRows = [
    {
      label: "Academic Performance",
      awarded: student.scores.academic,
      cap: SCORE_CAPS.academic,
      detail: "10th % (2.5) + 12th % (2.5) + CGPA (5.0)",
    },
    {
      label: "GitHub Profile & Collaborations",
      awarded: student.scores.github,
      cap: SCORE_CAPS.github,
      detail: "1y Contributions & Repos (5) + Monthly (2) + Community (3) + Collabs (5)",
    },
    {
      label: "Coding Practice Platform",
      awarded: student.scores.coding,
      cap: SCORE_CAPS.coding,
      detail: "LeetCode Badges (5) + Medium/Hard Solved (5)",
    },
    {
      label: "Internships & Research",
      awarded: student.scores.internship,
      cap: SCORE_CAPS.internship,
      detail: "DRDO/ISRO/IIT/NIT (5) · F500 (4) · Startup (3) · <3 Mo (2)",
    },
    {
      label: "Projects & In-House (UROP/SERI)",
      awarded: student.scores.projects,
      cap: SCORE_CAPS.projects,
      detail: "Core Projects (5) + FSD Project (5) + In-House (8)",
    },
    {
      label: "Certifications, Hackathons & SHL",
      awarded: student.scores.extras,
      cap: SCORE_CAPS.extras,
      detail: "Global Certs (15) + Hackathons (10) + SHL/NCET (10) + Memberships (2)",
    },
  ];

  const pageMeta: Record<StudentView, { title: string; subtitle: string }> = {
    overview: {
      title: `Welcome, ${student.fullName}`,
      subtitle: `${student.registerNumber} · SRM School of Computing Placement Profile`,
    },
    academics: {
      title: "Academic Details",
      subtitle: "Verified academic percentages, CGPA, and 10-mark rubric score.",
    },
    documents: {
      title: "Certifications & Documents",
      subtitle: "Upload mandatory marksheets, internship letters, and global certifications.",
    },
    projects: {
      title: "Projects & Full Stack",
      subtitle: "Manage deployed project links, Full-Stack apps, and UROP/SERI submissions.",
    },
    coding: {
      title: "Coding Platforms",
      subtitle: "Live synchronized GitHub and LeetCode activity diagnostics.",
    },
    settings: {
      title: "Account & Notifications",
      subtitle: "Manage your portal password and view coordinator notices.",
    },
  };

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6">
      {/* Top Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-border pb-5 sm:flex-row sm:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
              {pageMeta[view].title}
            </h1>
            <Badge variant={isVerified ? "success" : "warning"}>
              {isVerified ? (
                <>
                  <CheckCircle2 className="h-3 w-3" />
                  <span>Verified &amp; Eligible</span>
                </>
              ) : (
                <>
                  <Clock className="h-3 w-3" />
                  <span>Pending Review</span>
                </>
              )}
            </Badge>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">{pageMeta[view].subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isCoordinator && (
            <Link href="/coordinator/dashboard">
              <Button variant="outline" size="sm">
                <LayoutDashboard className="h-3.5 w-3.5" />
                <span>Coordinator View</span>
              </Button>
            </Link>
          )}
          <Link href="/student/submit">
            <Button variant="outline" size="sm">
              <UserPen className="h-3.5 w-3.5" />
              <span>Edit Profile</span>
            </Button>
          </Link>
        </div>
      </div>

      {/* =====================================================================
          VIEW 1: STUDENT OVERVIEW DASHBOARD
         ===================================================================== */}
      {view === "overview" && (
        <div className="space-y-6">
          {/* 4 Compact Stat Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Placement Score"
              value={`${student.scores.total.toFixed(1)}`}
              subtext="Out of 100 marks"
              icon={TrendingUp}
              tone="emerald"
            />
            <StatCard
              label="Batch Rank"
              value={student.rank !== null ? `#${student.rank}` : "Pending"}
              subtext={student.rank !== null ? "Cohort standing" : "Assigned after scoring"}
              icon={Award}
            />
            <StatCard
              label="Mandatory Marksheets"
              value={`${docAudit.uploadedCount} / ${docAudit.requiredTotal}`}
              subtext={docAudit.isComplete ? "All required uploaded" : docAudit.summaryText}
              icon={docAudit.isComplete ? CheckCircle2 : AlertTriangle}
              tone={docAudit.isComplete ? "emerald" : "amber"}
              onClick={() => router.push("/my-submission?view=documents")}
            />
            <StatCard
              label="Academic Score"
              value={`${student.scores.academic.toFixed(1)} / 10`}
              subtext={`CGPA ${student.cgpa.toFixed(2)}`}
              icon={GraduationCap}
              onClick={() => router.push("/my-submission?view=academics")}
            />
          </div>

          {/* Notifications & Missing Docs Action */}
          <NotificationBell />

          {!docAudit.isComplete && (
            <Card className="border-amber-300 dark:border-amber-800/60">
              <CardContent className="flex flex-col justify-between gap-3 pt-4 sm:flex-row sm:items-center">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                  <div>
                    <p className="text-xs font-semibold text-foreground">
                      Action Required: Upload Mandatory Marksheets
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      Missing: {docAudit.missingDocLabels.join(", ")}. Required before coordinator verification.
                    </p>
                  </div>
                </div>
                <Link href="/my-submission?view=documents" className="shrink-0">
                  <Button size="sm">
                    <span>Upload Documents</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </Link>
              </CardContent>
            </Card>
          )}

          {student.coordinatorNote && (
            <Card>
              <CardContent className="pt-4 text-xs">
                <span className="font-semibold text-foreground">Coordinator Note: </span>
                <span className="text-muted-foreground">{student.coordinatorNote}</span>
              </CardContent>
            </Card>
          )}

          {/* Score Breakdown */}
          <Card className="overflow-hidden">
            <CardHeader className="border-b border-border">
              <CardTitle>Placement Matrix Score Breakdown</CardTitle>
              <CardDescription>
                Component-wise marks awarded under the official 100-mark placement rubric.
              </CardDescription>
            </CardHeader>
            <div className="overflow-x-auto">
              <table className="portal-table">
                <thead>
                  <tr>
                    <th>Evaluation Component</th>
                    <th className="w-28">Progress</th>
                    <th className="w-24 text-right">Awarded</th>
                    <th className="w-20 text-right">Max</th>
                  </tr>
                </thead>
                <tbody>
                  {scoreRows.map((row) => {
                    const pct = Math.min(100, Math.round((row.awarded / row.cap) * 100));
                    return (
                      <tr key={row.label}>
                        <td>
                          <div className="font-medium text-foreground">{row.label}</div>
                          <div className="mt-0.5 text-[11px] text-muted-foreground">{row.detail}</div>
                        </td>
                        <td>
                          <div className="h-1.5 w-24 overflow-hidden rounded-full bg-muted">
                            <div
                              className="h-full rounded-full bg-emerald-600 dark:bg-emerald-500"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </td>
                        <td className="tnum text-right font-semibold text-emerald-700 dark:text-emerald-400">
                          {row.awarded.toFixed(1)}
                        </td>
                        <td className="tnum text-right text-muted-foreground">{row.cap} M</td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr className="border-t border-border bg-muted/40 font-semibold">
                    <td colSpan={2} className="px-4 py-3 text-xs text-foreground">
                      Total Placement Matrix Score
                    </td>
                    <td className="tnum px-4 py-3 text-right text-xs font-bold text-emerald-700 dark:text-emerald-400">
                      {student.scores.total.toFixed(1)}
                    </td>
                    <td className="tnum px-4 py-3 text-right text-xs text-muted-foreground">
                      100 M
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* =====================================================================
          VIEW 2: ACADEMIC DETAILS
         ===================================================================== */}
      {view === "academics" && (
        <div className="space-y-5">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between border-b border-border">
              <div>
                <CardTitle>Submitted Academic Credentials</CardTitle>
                <CardDescription>
                  Used to compute your 10-mark Academic Performance component.
                </CardDescription>
              </div>
              <Link href="/student/submit">
                <Button variant="outline" size="sm">
                  Update Marks
                </Button>
              </Link>
            </CardHeader>
            <CardContent className="grid gap-4 pt-5 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-md border border-border bg-muted/30 p-3.5">
                <p className="text-[11px] text-muted-foreground">10th Standard</p>
                <p className="tnum mt-1 text-lg font-bold text-foreground">
                  {student.tenthPercent.toFixed(2)}%
                </p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">Max weight: 2.5 M</p>
              </div>
              <div className="rounded-md border border-border bg-muted/30 p-3.5">
                <p className="text-[11px] text-muted-foreground">12th / Diploma</p>
                <p className="tnum mt-1 text-lg font-bold text-foreground">
                  {student.twelfthPercent.toFixed(2)}%
                </p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">Max weight: 2.5 M</p>
              </div>
              <div className="rounded-md border border-border bg-muted/30 p-3.5">
                <p className="text-[11px] text-muted-foreground">Degree CGPA</p>
                <p className="tnum mt-1 text-lg font-bold text-emerald-700 dark:text-emerald-400">
                  {student.cgpa.toFixed(2)} / 10
                </p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">Max weight: 5.0 M</p>
              </div>
              <div className="rounded-md border border-border bg-muted/30 p-3.5">
                <p className="text-[11px] text-muted-foreground">Faculty Advisor</p>
                <p className="mt-1 truncate text-sm font-semibold text-foreground">
                  {student.facultyAdvisor || "Not specified"}
                </p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  Academic Score: {student.scores.academic.toFixed(1)} / 10 M
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* =====================================================================
          VIEW 3: CERTIFICATIONS & DOCUMENTS
         ===================================================================== */}
      {view === "documents" && (
        <DocumentUploader
          studentId={student.id}
          uploadToken={student.id}
          initialDocs={student.documents}
          onChanged={() => router.refresh()}
        />
      )}

      {/* =====================================================================
          VIEW 4: PROJECTS & FULL STACK
         ===================================================================== */}
      {view === "projects" && (
        <LinkManager
          studentId={student.id}
          initialLinks={student.projectLinks}
          onChanged={() => router.refresh()}
        />
      )}

      {/* =====================================================================
          VIEW 5: CODING PLATFORMS
         ===================================================================== */}
      {view === "coding" && (
        <div className="space-y-4">
          <Card>
            <CardContent className="flex flex-col justify-between gap-3 pt-4 sm:flex-row sm:items-center">
              <div className="text-xs">
                <p className="font-semibold text-foreground">
                  GitHub ({student.scores.github.toFixed(1)} / 15 M) &amp; Coding Platforms ({student.scores.coding.toFixed(1)} / 10 M)
                </p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  Need to update your GitHub or LeetCode profile URL? Edit your profile to trigger a fresh sync.
                </p>
              </div>
              <Link href="/student/submit" className="shrink-0">
                <Button variant="outline" size="sm">
                  Update Profile URLs
                </Button>
              </Link>
            </CardContent>
          </Card>
          <ScrapeCards s={student} />
        </div>
      )}

      {/* =====================================================================
          VIEW 6: SETTINGS & NOTIFICATIONS
         ===================================================================== */}
      {view === "settings" && (
        <div className="space-y-6">
          <NotificationBell />
          <ChangePasswordCard />
        </div>
      )}
    </div>
  );
}
