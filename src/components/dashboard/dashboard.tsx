"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Award,
  Calculator,
  CheckCircle2,
  Clock,
  Download,
  FileCheck2,
  FileSpreadsheet,
  Filter,
  GraduationCap,
  KeyRound,
  Loader2,
  RefreshCw,
  Search,
  SlidersHorizontal,
  TrendingUp,
  Users,
} from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  Input,
  Select,
  StatCard,
} from "@/components/ui";
import { StudentDetailModal, type DetailTab } from "@/components/dashboard/student-detail-modal";
import { ResetRequestsPanel } from "@/components/dashboard/reset-requests";
import { ChangePasswordCard } from "@/components/student/change-password";
import { SCORE_CAPS, SRM_OFFICIAL_METRICS, type StudentDto } from "@/lib/types";
import { auditStudentDocuments } from "@/lib/categories";
import { cn, timeAgo } from "@/lib/utils";

type SortKey = "rank" | "totalScore" | "missingDocs" | "cgpa" | "name" | "registerNumber";
type StatusFilter = "ALL" | "PENDING" | "VERIFIED" | "MISSING_DOCS";
type DashboardView = "overview" | "students" | "verification" | "analytics" | "reports" | "settings";

interface DashboardProps {
  user: {
    fullName: string;
    role: string;
    evaluatorAssigned: boolean;
  };
}

function downloadCsvFile(filename: string, headers: string[], rows: (string | number)[][]) {
  const escape = (v: string | number) => {
    const str = String(v ?? "");
    return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
  };
  const csvContent =
    "\uFEFF" +
    [headers.map(escape).join(","), ...rows.map((r) => r.map(escape).join(","))].join("\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function Dashboard({ user }: DashboardProps) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const rawView = searchParams.get("view") || "overview";
  const view: DashboardView = (
    ["overview", "students", "verification", "analytics", "reports", "settings"].includes(rawView)
      ? rawView
      : "overview"
  ) as DashboardView;

  const [students, setStudents] = useState<StudentDto[]>([]);
  const [pendingResetsCount, setPendingResetsCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters & sorting
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [sortKey, setSortKey] = useState<SortKey>("rank");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [batchFilter, setBatchFilter] = useState("ALL");
  const [advisorFilter, setAdvisorFilter] = useState("ALL");
  const [minCgpaFilter, setMinCgpaFilter] = useState("ALL");

  // Modal & action state
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [modalInitialTab, setModalInitialTab] = useState<DetailTab>("scores");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [recalcBusy, setRecalcBusy] = useState(false);
  const [recalcMsg, setRecalcMsg] = useState<string | null>(null);

  const navigateView = (nextView: DashboardView, presetStatus?: StatusFilter) => {
    if (presetStatus) setStatusFilter(presetStatus);
    const url = nextView === "overview" ? "/coordinator/dashboard" : `/coordinator/dashboard?view=${nextView}`;
    router.push(url);
  };

  const openModal = (id: string, tab: DetailTab = "scores") => {
    setModalInitialTab(tab);
    setSelectedId(id);
  };

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [studentsRes, resetsRes] = await Promise.all([
        fetch("/api/students", { cache: "no-store" }),
        fetch("/api/auth/forgot/manage", { cache: "no-store" }).catch(() => null),
      ]);

      if (!studentsRes.ok) {
        if (studentsRes.status === 401 || studentsRes.status === 403) {
          setError("Access restricted to authorized faculty coordinators.");
        } else {
          setError("Failed to load student placement records.");
        }
        return;
      }
      const data = await studentsRes.json();
      setStudents(data.students ?? []);

      if (resetsRes && resetsRes.ok) {
        const rb = await resetsRes.json();
        const pending = (rb.requests ?? []).filter((r: { status: string }) => r.status === "PENDING").length;
        setPendingResetsCount(pending);
      }
    } catch {
      setError("Network connection error. Could not reach server.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function recalculate() {
    setRecalcBusy(true);
    setRecalcMsg(null);
    setError(null);
    try {
      const res = await fetch("/api/students/recalculate", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Recalculation failed");
      setRecalcMsg(data.message ?? `Recalculation complete: ${data.updated ?? 0} student(s) updated.`);
      await load();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Recalculation failed");
    } finally {
      setRecalcBusy(false);
    }
  }

  async function rescrape(s: StudentDto, e: React.MouseEvent) {
    e.stopPropagation();
    setBusyId(s.id);
    try {
      await fetch(`/api/students/${s.id}/rescrape`, { method: "POST" });
      await load();
    } finally {
      setBusyId(null);
    }
  }

  function exportStudentsReport(subset: StudentDto[], filenamePrefix: string) {
    if (!subset.length) return;
    const headers = [
      "Rank",
      "Register Number",
      "Full Name",
      "Email",
      "Faculty Advisor",
      "10th %",
      "12th %",
      "CGPA",
      "Document Status",
      "Missing Documents",
      "Academic Score (10)",
      "GitHub Score (15)",
      "Coding Score (10)",
      "Projects Score (18)",
      "Internship Score (10)",
      "Extras Score (37)",
      "Matrix Score (100)",
      "Verification Status",
    ];
    const rows = subset.map((s) => {
      const docAudit = auditStudentDocuments(s.documents);
      return [
        s.rank ?? "—",
        s.registerNumber,
        s.fullName,
        s.email,
        s.facultyAdvisor ?? "—",
        s.tenthPercent,
        s.twelfthPercent,
        s.cgpa,
        docAudit.summaryText,
        docAudit.missingDocLabels.join("; ") || "None",
        s.scores.academic,
        s.scores.github,
        s.scores.coding,
        s.scores.projects,
        s.scores.internship,
        s.scores.extras,
        s.scores.total,
        s.status,
      ];
    });
    downloadCsvFile(
      `${filenamePrefix}_${new Date().toISOString().slice(0, 10)}.csv`,
      headers,
      rows
    );
  }

  // Unique batch prefixes (e.g. RA22, RA23) and faculty advisors for advanced filters
  const batchOptions = useMemo(() => {
    const set = new Set<string>();
    for (const s of students) {
      const m = s.registerNumber.match(/^([A-Z]{2}\d{2})/);
      if (m) set.add(m[1]);
    }
    return Array.from(set).sort();
  }, [students]);

  const advisorOptions = useMemo(() => {
    const set = new Set<string>();
    for (const s of students) {
      if (s.facultyAdvisor?.trim()) set.add(s.facultyAdvisor.trim());
    }
    return Array.from(set).sort();
  }, [students]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = students.filter((s) => {
      if (q && !`${s.fullName} ${s.registerNumber} ${s.email}`.toLowerCase().includes(q)) {
        return false;
      }
      if (statusFilter === "MISSING_DOCS") {
        if (auditStudentDocuments(s.documents).isComplete) return false;
      } else if (statusFilter !== "ALL" && s.status !== statusFilter) {
        return false;
      }
      if (batchFilter !== "ALL" && !s.registerNumber.startsWith(batchFilter)) {
        return false;
      }
      if (advisorFilter !== "ALL" && (s.facultyAdvisor?.trim() ?? "") !== advisorFilter) {
        return false;
      }
      if (minCgpaFilter !== "ALL" && s.cgpa < Number(minCgpaFilter)) {
        return false;
      }
      return true;
    });

    const dir = sortDir === "asc" ? 1 : -1;
    list = [...list].sort((a, b) => {
      switch (sortKey) {
        case "rank": {
          const ra = a.rank ?? Number.MAX_SAFE_INTEGER;
          const rb = b.rank ?? Number.MAX_SAFE_INTEGER;
          return (ra - rb) * dir;
        }
        case "cgpa":
          return (a.cgpa - b.cgpa) * dir;
        case "name":
          return a.fullName.localeCompare(b.fullName) * dir;
        case "registerNumber":
          return a.registerNumber.localeCompare(b.registerNumber) * dir;
        case "missingDocs": {
          const ma = auditStudentDocuments(a.documents).missingCount;
          const mb = auditStudentDocuments(b.documents).missingCount;
          if (ma !== mb) return (mb - ma) * dir;
          return a.registerNumber.localeCompare(b.registerNumber);
        }
        default:
          return (b.scores.total - a.scores.total) * dir;
      }
    });
    return list;
  }, [students, query, statusFilter, batchFilter, advisorFilter, minCgpaFilter, sortKey, sortDir]);

  const stats = useMemo(() => {
    const total = students.length;
    const verified = students.filter((s) => s.status === "VERIFIED").length;
    const pending = students.filter((s) => s.status === "PENDING").length;
    const missingDocs = students.filter(
      (s) => auditStudentDocuments(s.documents).missingCount > 0
    ).length;
    const pendingDocItems = students.reduce(
      (acc, s) =>
        acc +
        s.documents.filter((d) => d.status === "PENDING").length +
        s.projectLinks.filter((l) => l.status === "PENDING").length,
      0
    );
    const avgScore = total
      ? Math.round((students.reduce((a, s) => a + s.scores.total, 0) / total) * 10) / 10
      : 0;
    const avgCgpa = total
      ? Math.round((students.reduce((a, s) => a + s.cgpa, 0) / total) * 100) / 100
      : 0;
    const avg10th = total
      ? Math.round((students.reduce((a, s) => a + s.tenthPercent, 0) / total) * 10) / 10
      : 0;
    const avg12th = total
      ? Math.round((students.reduce((a, s) => a + s.twelfthPercent, 0) / total) * 10) / 10
      : 0;

    const categoryAvgs = {
      academic: total ? students.reduce((a, s) => a + s.scores.academic, 0) / total : 0,
      github: total ? students.reduce((a, s) => a + s.scores.github, 0) / total : 0,
      coding: total ? students.reduce((a, s) => a + s.scores.coding, 0) / total : 0,
      projects: total ? students.reduce((a, s) => a + s.scores.projects, 0) / total : 0,
      internship: total ? students.reduce((a, s) => a + s.scores.internship, 0) / total : 0,
      extras: total ? students.reduce((a, s) => a + s.scores.extras, 0) / total : 0,
    };

    const distribution = [
      { label: "90–100", count: students.filter((s) => s.scores.total >= 90).length },
      { label: "75–89", count: students.filter((s) => s.scores.total >= 75 && s.scores.total < 90).length },
      { label: "60–74", count: students.filter((s) => s.scores.total >= 60 && s.scores.total < 75).length },
      { label: "40–59", count: students.filter((s) => s.scores.total >= 40 && s.scores.total < 60).length },
      { label: "< 40", count: students.filter((s) => s.scores.total < 40).length },
    ];

    const recentActivity = [...students]
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      .slice(0, 5);

    return {
      total,
      verified,
      pending,
      missingDocs,
      pendingDocItems,
      avgScore,
      avgCgpa,
      avg10th,
      avg12th,
      categoryAvgs,
      distribution,
      recentActivity,
    };
  }, [students]);

  const verificationQueue = useMemo(() => {
    return students.filter((s) => {
      const pendingDocs = s.documents.some((d) => d.status === "PENDING");
      const pendingLinks = s.projectLinks.some((l) => l.status === "PENDING");
      const missingMandatory = !auditStudentDocuments(s.documents).isComplete;
      return s.status === "PENDING" || pendingDocs || pendingLinks || missingMandatory;
    });
  }, [students]);

  const activeAdvancedCount =
    (batchFilter !== "ALL" ? 1 : 0) +
    (advisorFilter !== "ALL" ? 1 : 0) +
    (minCgpaFilter !== "ALL" ? 1 : 0);

  const maxDistCount = Math.max(1, ...stats.distribution.map((d) => d.count));

  const pageMeta: Record<DashboardView, { title: string; subtitle: string }> = {
    overview: {
      title: `Welcome back, ${user.fullName}`,
      subtitle: "Placement readiness overview, pending verifications, and cohort score distribution.",
    },
    students: {
      title: "Student Management",
      subtitle: "Search, filter, audit, and score registered placement candidates.",
    },
    verification: {
      title: "Document Verification",
      subtitle: "Review pending academic marksheets, certificates, and project links.",
    },
    analytics: {
      title: "Academic & Placement Analytics",
      subtitle: "Cohort performance breakdown across official 100-mark evaluation categories.",
    },
    reports: {
      title: "Reports & Exports",
      subtitle: "Download Excel-compatible spreadsheets and run cohort-wide score recalculations.",
    },
    settings: {
      title: "Settings & Account Recovery",
      subtitle: "Manage student password reset requests and coordinator account security.",
    },
  };

  return (
    <div className="space-y-6">
      {/* Top Page Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-border pb-5 sm:flex-row sm:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
              {pageMeta[view].title}
            </h1>
            {view === "overview" && (
              <Badge variant="default">Evaluator Coordinator</Badge>
            )}
          </div>
          <p className="mt-1 text-xs text-muted-foreground">{pageMeta[view].subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={load} disabled={loading}>
            <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} />
            <span>Refresh</span>
          </Button>
          <Button variant="outline" size="sm" onClick={recalculate} disabled={recalcBusy}>
            {recalcBusy ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Calculator className="h-3.5 w-3.5" />
            )}
            <span>Recalculate</span>
          </Button>
          <Button
            size="sm"
            onClick={() => exportStudentsReport(students, "SRM_Placement_Cohort_Report")}
            disabled={!students.length}
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export Excel/CSV</span>
          </Button>
        </div>
      </div>

      {/* Feedback Banners */}
      {recalcMsg && (
        <div className="flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-300">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{recalcMsg}</span>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* =====================================================================
          VIEW 1: OVERVIEW DASHBOARD
         ===================================================================== */}
      {view === "overview" && (
        <div className="space-y-6">
          {/* 4 Compact Stat Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Total Students"
              value={stats.total}
              subtext="Registered in cohort"
              icon={Users}
              onClick={() => navigateView("students", "ALL")}
            />
            <StatCard
              label="Verified Students"
              value={stats.verified}
              subtext={
                stats.total
                  ? `${Math.round((stats.verified / stats.total) * 100)}% of cohort audited`
                  : "No records yet"
              }
              icon={CheckCircle2}
              tone="emerald"
              onClick={() => navigateView("students", "VERIFIED")}
            />
            <StatCard
              label="Pending Submissions"
              value={stats.pending}
              subtext={`${stats.missingDocs} missing mandatory docs`}
              icon={Clock}
              tone="amber"
              onClick={() => navigateView("verification")}
            />
            <StatCard
              label="Average Placement Score"
              value={`${stats.avgScore.toFixed(1)}`}
              subtext="Out of 100 marks"
              icon={TrendingUp}
              tone="emerald"
              onClick={() => navigateView("analytics")}
            />
          </div>

          {/* Main Dashboard 2-Column Layout */}
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Left Column: Pending Tasks + Recent Activity */}
            <div className="space-y-6 lg:col-span-7">
              <Card>
                <CardHeader className="border-b border-border">
                  <CardTitle>Important Pending Tasks</CardTitle>
                  <CardDescription>
                    Items requiring coordinator verification or follow-up.
                  </CardDescription>
                </CardHeader>
                <CardContent className="divide-y divide-border pt-0">
                  <div className="flex items-center justify-between gap-3 py-3.5">
                    <div className="flex items-center gap-3">
                      <span className="flex h-8 w-8 items-center justify-center rounded-md bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-400">
                        <Clock className="h-4 w-4" />
                      </span>
                      <div>
                        <p className="text-xs font-semibold text-foreground">
                          {stats.pending} candidate{stats.pending === 1 ? "" : "s"} awaiting final verification
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          {stats.pendingDocItems} uploaded document/link items pending review
                        </p>
                      </div>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => navigateView("verification")}
                    >
                      <span>Review</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  </div>

                  <div className="flex items-center justify-between gap-3 py-3.5">
                    <div className="flex items-center gap-3">
                      <span className="flex h-8 w-8 items-center justify-center rounded-md bg-red-50 text-red-700 dark:bg-red-950/50 dark:text-red-400">
                        <AlertTriangle className="h-4 w-4" />
                      </span>
                      <div>
                        <p className="text-xs font-semibold text-foreground">
                          {stats.missingDocs} student{stats.missingDocs === 1 ? "" : "s"} missing mandatory marksheets
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          10th, 12th, or CGPA marksheets not yet uploaded
                        </p>
                      </div>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => navigateView("students", "MISSING_DOCS")}
                    >
                      <span>View List</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  </div>

                  <div className="flex items-center justify-between gap-3 py-3.5">
                    <div className="flex items-center gap-3">
                      <span className="flex h-8 w-8 items-center justify-center rounded-md bg-muted text-muted-foreground">
                        <KeyRound className="h-4 w-4" />
                      </span>
                      <div>
                        <p className="text-xs font-semibold text-foreground">
                          {pendingResetsCount} password reset request{pendingResetsCount === 1 ? "" : "s"}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          Manual identity verification requests from students
                        </p>
                      </div>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => navigateView("settings")}
                    >
                      <span>Manage</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between border-b border-border">
                  <div>
                    <CardTitle>Recent Activity</CardTitle>
                    <CardDescription>Latest updated candidate profiles.</CardDescription>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => navigateView("students", "ALL")}
                  >
                    <span>All Students</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </CardHeader>
                <CardContent className="pt-2">
                  {loading ? (
                    <div className="flex items-center gap-2 py-8 text-xs text-muted-foreground">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Loading activity…</span>
                    </div>
                  ) : stats.recentActivity.length === 0 ? (
                    <EmptyState icon={Users} title="No student submissions yet" />
                  ) : (
                    <div className="divide-y divide-border">
                      {stats.recentActivity.map((s) => (
                        <div
                          key={s.id}
                          className="flex items-center justify-between gap-3 py-3"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="truncate text-xs font-semibold text-foreground">
                                {s.fullName}
                              </span>
                              <span className="font-mono text-[11px] text-muted-foreground">
                                {s.registerNumber}
                              </span>
                            </div>
                            <p className="mt-0.5 text-[11px] text-muted-foreground">
                              Updated {timeAgo(s.updatedAt)} · Score{" "}
                              <span className="tnum font-medium text-foreground">
                                {s.scores.total.toFixed(1)}/100
                              </span>
                            </p>
                          </div>
                          <div className="flex shrink-0 items-center gap-2">
                            <Badge variant={s.status === "VERIFIED" ? "success" : "warning"}>
                              {s.status === "VERIFIED" ? "Verified" : "Pending"}
                            </Badge>
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-7 px-2.5 text-[11px]"
                              onClick={() => openModal(s.id, "scores")}
                            >
                              Open
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Right Column: Score Distribution & Academic Performance Overview */}
            <div className="space-y-6 lg:col-span-5">
              <Card>
                <CardHeader className="border-b border-border">
                  <CardTitle>Placement Score Distribution</CardTitle>
                  <CardDescription>
                    Candidate count across 100-mark evaluation bands.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3 pt-4">
                  {stats.distribution.map((band) => {
                    const pct = Math.round((band.count / maxDistCount) * 100);
                    return (
                      <div key={band.label} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="tnum font-medium text-foreground">{band.label} pts</span>
                          <span className="tnum text-muted-foreground">
                            {band.count} student{band.count === 1 ? "" : "s"}
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                          <div
                            className="h-full rounded-full bg-emerald-600 transition-all dark:bg-emerald-500"
                            style={{ width: `${band.count > 0 ? Math.max(6, pct) : 0}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="border-b border-border">
                  <CardTitle>Academic Performance Overview</CardTitle>
                  <CardDescription>
                    Cohort averages across submitted academic credentials.
                  </CardDescription>
                </CardHeader>
                <CardContent className="pt-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-md border border-border bg-muted/30 p-3">
                      <p className="text-[11px] text-muted-foreground">Average CGPA</p>
                      <p className="tnum mt-1 text-lg font-bold text-foreground">
                        {stats.avgCgpa.toFixed(2)}
                        <span className="text-xs font-normal text-muted-foreground"> / 10</span>
                      </p>
                    </div>
                    <div className="rounded-md border border-border bg-muted/30 p-3">
                      <p className="text-[11px] text-muted-foreground">Avg Academic Score</p>
                      <p className="tnum mt-1 text-lg font-bold text-emerald-700 dark:text-emerald-400">
                        {stats.categoryAvgs.academic.toFixed(1)}
                        <span className="text-xs font-normal text-muted-foreground"> / 10</span>
                      </p>
                    </div>
                    <div className="rounded-md border border-border bg-muted/30 p-3">
                      <p className="text-[11px] text-muted-foreground">Avg 10th Standard</p>
                      <p className="tnum mt-1 text-base font-semibold text-foreground">
                        {stats.avg10th.toFixed(1)}%
                      </p>
                    </div>
                    <div className="rounded-md border border-border bg-muted/30 p-3">
                      <p className="text-[11px] text-muted-foreground">Avg 12th Standard</p>
                      <p className="tnum mt-1 text-base font-semibold text-foreground">
                        {stats.avg12th.toFixed(1)}%
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          VIEW 2: STUDENT MANAGEMENT
         ===================================================================== */}
      {view === "students" && (
        <Card className="overflow-hidden">
          <div className="space-y-3 border-b border-border p-4">
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div className="relative flex-1 md:max-w-sm">
                <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search by name, registration number, or email…"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  className="pl-8"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
                  aria-label="Filter by verification status"
                >
                  <option value="ALL">All Statuses</option>
                  <option value="PENDING">Pending Review</option>
                  <option value="VERIFIED">Verified Only</option>
                  <option value="MISSING_DOCS">Missing Documents</option>
                </Select>

                <Select
                  value={sortKey}
                  onChange={(e) => {
                    const next = e.target.value as SortKey;
                    setSortKey(next);
                    setSortDir(next === "totalScore" || next === "cgpa" ? "asc" : "asc");
                  }}
                  aria-label="Sort students"
                >
                  <option value="rank">Sort: Batch Rank</option>
                  <option value="totalScore">Sort: Placement Score</option>
                  <option value="cgpa">Sort: CGPA</option>
                  <option value="missingDocs">Sort: Missing Docs</option>
                  <option value="name">Sort: Student Name</option>
                  <option value="registerNumber">Sort: Register No.</option>
                </Select>

                <Button
                  variant={showAdvancedFilters || activeAdvancedCount > 0 ? "secondary" : "outline"}
                  size="sm"
                  onClick={() => setShowAdvancedFilters((v) => !v)}
                  className="h-9 gap-1.5"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  <span>Filters</span>
                  {activeAdvancedCount > 0 && (
                    <Badge variant="default" className="ml-0.5 px-1.5 py-0 text-[10px]">
                      {activeAdvancedCount}
                    </Badge>
                  )}
                </Button>
              </div>
            </div>

            {/* Collapsible Advanced Filters */}
            {showAdvancedFilters && (
              <div className="flex flex-wrap items-end gap-3 rounded-md border border-border bg-muted/30 p-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-muted-foreground">
                    Batch / Cohort Prefix
                  </label>
                  <Select
                    value={batchFilter}
                    onChange={(e) => setBatchFilter(e.target.value)}
                    className="h-8 min-w-[130px]"
                  >
                    <option value="ALL">All Batches</option>
                    {batchOptions.map((b) => (
                      <option key={b} value={b}>
                        {b} Series
                      </option>
                    ))}
                  </Select>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-muted-foreground">
                    Faculty Advisor
                  </label>
                  <Select
                    value={advisorFilter}
                    onChange={(e) => setAdvisorFilter(e.target.value)}
                    className="h-8 min-w-[170px]"
                  >
                    <option value="ALL">All Faculty Advisors</option>
                    {advisorOptions.map((fa) => (
                      <option key={fa} value={fa}>
                        {fa}
                      </option>
                    ))}
                  </Select>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-muted-foreground">
                    Minimum CGPA
                  </label>
                  <Select
                    value={minCgpaFilter}
                    onChange={(e) => setMinCgpaFilter(e.target.value)}
                    className="h-8 min-w-[120px]"
                  >
                    <option value="ALL">Any CGPA</option>
                    <option value="9.0">≥ 9.0 CGPA</option>
                    <option value="8.5">≥ 8.5 CGPA</option>
                    <option value="7.5">≥ 7.5 CGPA</option>
                  </Select>
                </div>

                {activeAdvancedCount > 0 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setBatchFilter("ALL");
                      setAdvisorFilter("ALL");
                      setMinCgpaFilter("ALL");
                    }}
                    className="h-8 text-xs"
                  >
                    Clear filters
                  </Button>
                )}
              </div>
            )}
          </div>

          {/* Results Count Bar */}
          <div className="flex items-center justify-between border-b border-border bg-muted/20 px-4 py-2 text-[11px] text-muted-foreground">
            <span>
              Showing <strong className="text-foreground">{filtered.length}</strong> of{" "}
              <strong className="text-foreground">{students.length}</strong> students
            </span>
          </div>

          {/* Desktop Table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="portal-table">
              <thead>
                <tr>
                  <th className="w-16">Rank</th>
                  <th>Student</th>
                  <th>CGPA</th>
                  <th>Status</th>
                  <th>Mandatory Docs</th>
                  <th className="text-right">Placement Score</th>
                  <th className="w-52 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading && (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-muted-foreground">
                      <Loader2 className="mr-2 inline h-4 w-4 animate-spin text-emerald-700 dark:text-emerald-400" />
                      Loading student records…
                    </td>
                  </tr>
                )}
                {!loading && filtered.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-muted-foreground">
                      No students match the selected search or filters.
                    </td>
                  </tr>
                )}
                {filtered.map((s) => {
                  const docAudit = auditStudentDocuments(s.documents);
                  return (
                    <tr key={s.id}>
                      <td className="tnum font-semibold text-emerald-700 dark:text-emerald-400">
                        {s.rank ? `#${s.rank}` : "—"}
                      </td>
                      <td>
                        <div className="font-semibold text-foreground">{s.fullName}</div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
                          <span className="font-mono">{s.registerNumber}</span>
                          <span>·</span>
                          <span>{s.email}</span>
                          {s.facultyAdvisor && (
                            <>
                              <span>·</span>
                              <span>FA: {s.facultyAdvisor}</span>
                            </>
                          )}
                        </div>
                      </td>
                      <td className="tnum font-medium">{s.cgpa.toFixed(2)}</td>
                      <td>
                        <Badge variant={s.status === "VERIFIED" ? "success" : "warning"}>
                          {s.status === "VERIFIED" ? "Verified" : "Pending"}
                        </Badge>
                      </td>
                      <td>
                        {docAudit.isComplete ? (
                          <Badge variant="success">
                            <CheckCircle2 className="h-3 w-3" />
                            <span>Complete ({docAudit.uploadedCount}/{docAudit.requiredTotal})</span>
                          </Badge>
                        ) : (
                          <Badge
                            variant="warning"
                            title={`Missing: ${docAudit.missingDocLabels.join(", ")}`}
                          >
                            <AlertTriangle className="h-3 w-3" />
                            <span>{docAudit.summaryText}</span>
                          </Badge>
                        )}
                      </td>
                      <td className="tnum text-right">
                        <span className="font-bold text-foreground">{s.scores.total.toFixed(1)}</span>
                        <span className="text-[11px] text-muted-foreground"> / 100</span>
                      </td>
                      <td className="text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 px-2.5 text-[11px]"
                            onClick={() => openModal(s.id, "documents")}
                          >
                            Docs
                          </Button>
                          <Button
                            size="sm"
                            className="h-7 px-2.5 text-[11px]"
                            onClick={() => openModal(s.id, "scores")}
                          >
                            Review
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            title="Re-scrape GitHub & LeetCode"
                            disabled={busyId === s.id}
                            onClick={(e) => rescrape(s, e)}
                            className="h-7 w-7"
                          >
                            <RefreshCw
                              className={cn("h-3.5 w-3.5", busyId === s.id && "animate-spin")}
                            />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Card Layout */}
          <div className="divide-y divide-border md:hidden">
            {loading && (
              <div className="py-8 text-center text-xs text-muted-foreground">
                <Loader2 className="mr-2 inline h-4 w-4 animate-spin" />
                Loading students…
              </div>
            )}
            {!loading && filtered.length === 0 && (
              <EmptyState icon={Filter} title="No matching students" />
            )}
            {filtered.map((s) => {
              const docAudit = auditStudentDocuments(s.documents);
              return (
                <div key={s.id} className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="tnum text-xs font-bold text-emerald-700 dark:text-emerald-400">
                          {s.rank ? `#${s.rank}` : "—"}
                        </span>
                        <h3 className="truncate text-sm font-semibold text-foreground">
                          {s.fullName}
                        </h3>
                      </div>
                      <p className="mt-0.5 font-mono text-[11px] text-muted-foreground">
                        {s.registerNumber} · CGPA {s.cgpa.toFixed(2)}
                      </p>
                    </div>
                    <div className="tnum text-right">
                      <span className="text-base font-bold text-foreground">
                        {s.scores.total.toFixed(1)}
                      </span>
                      <span className="text-[11px] text-muted-foreground"> / 100</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant={s.status === "VERIFIED" ? "success" : "warning"}>
                      {s.status === "VERIFIED" ? "Verified" : "Pending"}
                    </Badge>
                    <Badge variant={docAudit.isComplete ? "success" : "warning"}>
                      {docAudit.isComplete ? "Docs Complete" : docAudit.summaryText}
                    </Badge>
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <Button
                      size="sm"
                      variant="outline"
                      className="flex-1"
                      onClick={() => openModal(s.id, "documents")}
                    >
                      Documents
                    </Button>
                    <Button
                      size="sm"
                      className="flex-1"
                      onClick={() => openModal(s.id, "scores")}
                    >
                      Review &amp; Score
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {/* =====================================================================
          VIEW 3: DOCUMENT VERIFICATION QUEUE
         ===================================================================== */}
      {view === "verification" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <StatCard
              label="Candidates in Queue"
              value={verificationQueue.length}
              subtext="Pending status, docs, or missing proofs"
              icon={FileCheck2}
              tone="amber"
            />
            <StatCard
              label="Pending Document / Link Items"
              value={stats.pendingDocItems}
              subtext="Individual uploads awaiting review"
              icon={Clock}
            />
            <StatCard
              label="Missing Mandatory Marksheets"
              value={stats.missingDocs}
              subtext="10th, 12th, or CGPA missing"
              icon={AlertTriangle}
              tone="red"
            />
          </div>

          <Card>
            <CardHeader className="border-b border-border">
              <CardTitle>Verification Queue</CardTitle>
              <CardDescription>
                Open any candidate to inspect uploaded PDFs/images, verify or reject individual proofs, or batch-verify pending items.
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-2">
              {loading ? (
                <div className="flex items-center gap-2 py-8 text-xs text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" /> Loading verification queue…
                </div>
              ) : verificationQueue.length === 0 ? (
                <EmptyState icon={CheckCircle2} title="All candidates verified">
                  Every registered student has complete mandatory documents and verified status.
                </EmptyState>
              ) : (
                <div className="divide-y divide-border">
                  {verificationQueue.map((s) => {
                    const audit = auditStudentDocuments(s.documents);
                    const pendingItems =
                      s.documents.filter((d) => d.status === "PENDING").length +
                      s.projectLinks.filter((l) => l.status === "PENDING").length;

                    return (
                      <div
                        key={s.id}
                        className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center"
                      >
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-semibold text-foreground">
                              {s.fullName}
                            </span>
                            <span className="font-mono text-xs text-muted-foreground">
                              {s.registerNumber}
                            </span>
                            <Badge variant={s.status === "VERIFIED" ? "success" : "warning"}>
                              {s.status === "VERIFIED" ? "Candidate Verified" : "Pending Verification"}
                            </Badge>
                            {pendingItems > 0 && (
                              <Badge variant="outline">
                                {pendingItems} item{pendingItems === 1 ? "" : "s"} to review
                              </Badge>
                            )}
                          </div>

                          {/* Mandatory Marksheets Status Pills */}
                          <div className="flex flex-wrap items-center gap-1.5">
                            {audit.checklist.map((item) => (
                              <span
                                key={item.category}
                                className={cn(
                                  "inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-medium",
                                  item.uploaded
                                    ? item.status === "VERIFIED"
                                      ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                                      : "bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300"
                                    : "bg-red-50 text-red-700 dark:bg-red-950/50 dark:text-red-300"
                                )}
                              >
                                {item.uploaded ? (
                                  <CheckCircle2 className="h-3 w-3" />
                                ) : (
                                  <AlertTriangle className="h-3 w-3" />
                                )}
                                <span>{item.label}</span>
                              </span>
                            ))}
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => openModal(s.id, "documents")}
                          >
                            Review Documents
                          </Button>
                          <Button
                            size="sm"
                            onClick={() => openModal(s.id, "scores")}
                          >
                            Score &amp; Verify
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* =====================================================================
          VIEW 4: ACADEMIC & PLACEMENT ANALYTICS
         ===================================================================== */}
      {view === "analytics" && (
        <div className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Component Score Averages */}
            <Card>
              <CardHeader className="border-b border-border">
                <CardTitle>Component Averages vs Rubric Caps</CardTitle>
                <CardDescription>
                  Cohort average marks earned across the 6 scoring domains.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3.5 pt-4">
                {(
                  [
                    ["Academic Marks", stats.categoryAvgs.academic, SCORE_CAPS.academic],
                    ["GitHub Profile", stats.categoryAvgs.github, SCORE_CAPS.github],
                    ["Coding Platforms", stats.categoryAvgs.coding, SCORE_CAPS.coding],
                    ["Projects & FSD", stats.categoryAvgs.projects, SCORE_CAPS.projects],
                    ["Internships", stats.categoryAvgs.internship, SCORE_CAPS.internship],
                    ["Certs, Hackathons & SHL", stats.categoryAvgs.extras, SCORE_CAPS.extras],
                  ] as const
                ).map(([label, avg, cap]) => {
                  const pct = Math.min(100, Math.round((avg / cap) * 100));
                  return (
                    <div key={label} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-foreground">{label}</span>
                        <span className="tnum text-muted-foreground">
                          <strong className="text-foreground">{avg.toFixed(1)}</strong> / {cap} M ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full bg-emerald-600 dark:bg-emerald-500"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>

            {/* Academic CGPA & Score Distribution */}
            <Card>
              <CardHeader className="border-b border-border">
                <CardTitle>Score Distribution &amp; Academic Bands</CardTitle>
                <CardDescription>
                  Breakdown of candidate placement readiness across score ranges.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-5 pt-4">
                <div className="space-y-2.5">
                  {stats.distribution.map((band) => {
                    const pct = stats.total ? Math.round((band.count / stats.total) * 100) : 0;
                    return (
                      <div key={band.label} className="flex items-center gap-3 text-xs">
                        <span className="tnum w-16 shrink-0 font-medium text-foreground">
                          {band.label}
                        </span>
                        <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-muted">
                          <div
                            className="h-full rounded-full bg-emerald-600 dark:bg-emerald-500"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="tnum w-20 text-right text-muted-foreground">
                          {band.count} ({pct}%)
                        </span>
                      </div>
                    );
                  })}
                </div>

                <div className="grid grid-cols-3 gap-2 border-t border-border pt-4">
                  <div className="rounded-md border border-border bg-muted/30 p-2.5 text-center">
                    <p className="text-[11px] text-muted-foreground">Avg 10th</p>
                    <p className="tnum mt-0.5 text-sm font-bold text-foreground">
                      {stats.avg10th.toFixed(1)}%
                    </p>
                  </div>
                  <div className="rounded-md border border-border bg-muted/30 p-2.5 text-center">
                    <p className="text-[11px] text-muted-foreground">Avg 12th</p>
                    <p className="tnum mt-0.5 text-sm font-bold text-foreground">
                      {stats.avg12th.toFixed(1)}%
                    </p>
                  </div>
                  <div className="rounded-md border border-border bg-muted/30 p-2.5 text-center">
                    <p className="text-[11px] text-muted-foreground">Avg CGPA</p>
                    <p className="tnum mt-0.5 text-sm font-bold text-emerald-700 dark:text-emerald-400">
                      {stats.avgCgpa.toFixed(2)}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Official 13-Criteria Placement Matrix Reference */}
          <Card className="overflow-hidden">
            <CardHeader className="border-b border-border">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Award className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
                    <span>Official 13-Criteria Placement Matrix (100 Marks)</span>
                  </CardTitle>
                  <CardDescription className="mt-0.5">
                    Standard evaluation rubric for SRM School of Computing Batches 2022–2026 &amp; 2023–2027.
                  </CardDescription>
                </div>
                <Badge variant="success">100.0 M</Badge>
              </div>
            </CardHeader>
            <div className="overflow-x-auto">
              <table className="portal-table">
                <thead>
                  <tr>
                    <th className="w-12">#</th>
                    <th>Criterion</th>
                    <th className="w-24 text-center">Marks</th>
                    <th>Criteria &amp; Split-Up</th>
                  </tr>
                </thead>
                <tbody>
                  {SRM_OFFICIAL_METRICS.map((m, idx) => (
                    <tr key={m.id}>
                      <td className="tnum font-medium text-muted-foreground">{idx + 1}</td>
                      <td className="font-semibold text-foreground">{m.name}</td>
                      <td className="tnum text-center font-semibold text-emerald-700 dark:text-emerald-400">
                        {m.allottedMarks} M
                      </td>
                      <td className="text-muted-foreground">{m.splitUp}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* =====================================================================
          VIEW 5: REPORTS & EXPORTS
         ===================================================================== */}
      {view === "reports" && (
        <div className="space-y-4">
          <Card>
            <CardHeader className="border-b border-border">
              <CardTitle>Cohort Spreadsheets &amp; Shortlists</CardTitle>
              <CardDescription>
                Exports are UTF-8 CSV files formatted for direct opening in Microsoft Excel and Google Sheets.
              </CardDescription>
            </CardHeader>
            <CardContent className="divide-y divide-border pt-0">
              <div className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center">
                <div className="flex items-start gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400">
                    <FileSpreadsheet className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-xs font-semibold text-foreground">
                      Full Cohort Placement Matrix ({students.length} students)
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      Includes rank, registration number, academics, 6-component score breakdown, document audit, and status.
                    </p>
                  </div>
                </div>
                <Button
                  size="sm"
                  disabled={!students.length}
                  onClick={() => exportStudentsReport(students, "SRM_Placement_Cohort_Full")}
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Download Report</span>
                </Button>
              </div>

              <div className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center">
                <div className="flex items-start gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400">
                    <GraduationCap className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-xs font-semibold text-foreground">
                      Verified Candidates Shortlist ({stats.verified} students)
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      Audited and verified students only, ordered by batch rank for placement drives.
                    </p>
                  </div>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!stats.verified}
                  onClick={() =>
                    exportStudentsReport(
                      students.filter((s) => s.status === "VERIFIED"),
                      "SRM_Placement_Verified_Shortlist"
                    )
                  }
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Download Shortlist</span>
                </Button>
              </div>

              <div className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center">
                <div className="flex items-start gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-400">
                    <AlertTriangle className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-xs font-semibold text-foreground">
                      Missing Mandatory Documents Audit ({stats.missingDocs} students)
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      Candidates who have not uploaded all required 10th, 12th, and CGPA marksheets.
                    </p>
                  </div>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!stats.missingDocs}
                  onClick={() =>
                    exportStudentsReport(
                      students.filter((s) => !auditStudentDocuments(s.documents).isComplete),
                      "SRM_Missing_Documents_Audit"
                    )
                  }
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Download Audit</span>
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex flex-col justify-between gap-3 pt-5 sm:flex-row sm:items-center">
              <div>
                <h3 className="text-xs font-semibold text-foreground">
                  Batch Score &amp; Rank Recalculation
                </h3>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  Re-evaluates academic scores from stored marks, fills zero-valued platform scores from scrapes, and updates dense ranks.
                </p>
              </div>
              <Button variant="outline" size="sm" onClick={recalculate} disabled={recalcBusy}>
                {recalcBusy ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Calculator className="h-3.5 w-3.5" />
                )}
                <span>Recalculate All Scores</span>
              </Button>
            </CardContent>
          </Card>
        </div>
      )}

      {/* =====================================================================
          VIEW 6: SETTINGS & ACCOUNT RECOVERY
         ===================================================================== */}
      {view === "settings" && (
        <div className="space-y-6">
          <ResetRequestsPanel />
          <ChangePasswordCard />
        </div>
      )}

      {/* Student Audit & Scoring Modal */}
      {selectedId && (
        <StudentDetailModal
          studentId={selectedId}
          initialTab={modalInitialTab}
          onClose={() => setSelectedId(null)}
          onChanged={load}
        />
      )}
    </div>
  );
}
