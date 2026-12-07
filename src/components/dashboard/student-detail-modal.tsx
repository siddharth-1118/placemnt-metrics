"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Code2,
  FileCheck2,
  LayoutList,
  Loader2,
  RefreshCw,
  ShieldCheck,
  UserRound,
  X,
} from "lucide-react";
import { Badge, Button, Input, Label } from "@/components/ui";
import { GithubCard } from "@/components/dashboard/github-card";
import { LeetcodeCard } from "@/components/dashboard/leetcode-card";
import { VerificationPanel } from "@/components/dashboard/verification-panel";
import { SCORE_CAPS, SRM_OFFICIAL_METRICS, type ScoreBreakdown, type StudentDto } from "@/lib/types";
import { auditStudentDocuments } from "@/lib/categories";
import { cn, fmtNumber, fmtPct, timeAgo } from "@/lib/utils";

export type DetailTab = "scores" | "documents" | "coding";

const SCORE_FIELDS: { key: keyof ScoreBreakdown & string; label: string; cap: number; hint: string }[] = [
  { key: "academic", label: "Academic Marks", cap: SCORE_CAPS.academic, hint: "10th % (2.5) + 12th % (2.5) + CGPA (5.0)" },
  { key: "github", label: "GitHub Profile", cap: SCORE_CAPS.github, hint: "1y Contribs/Repos (5) + Monthly (2) + Community (3) + Collabs (5)" },
  { key: "coding", label: "Coding Platforms", cap: SCORE_CAPS.coding, hint: "Badges/Recognitions (5) + Medium/Hard Solved (5)" },
  { key: "internship", label: "Internship Experience", cap: SCORE_CAPS.internship, hint: "DRDO/ISRO/IIT/NIT (5) · F500 (4) · Startup (3) · <3 Mo (2)" },
  { key: "projects", label: "Projects & FSD", cap: SCORE_CAPS.projects, hint: "Projects Done (5) + FSD Project (5) + Inhouse UROP/SERI (8)" },
  { key: "extras", label: "Certs, Hackathons & SHL", cap: SCORE_CAPS.extras, hint: "Global Certs (15) + Hackathons (10) + SHL (10) + Memberships (2)" },
];

function diffRows(s: StudentDto) {
  const gh = s.scrapes.find((x) => x.platform === "GITHUB");
  const lc = s.scrapes.find((x) => x.platform === "LEETCODE");
  const ghData = gh?.data && "publicRepos" in gh.data ? gh.data : null;
  const lcData = lc?.data && "solvedTotal" in lc.data ? lc.data : null;
  const rows: { label: string; submitted: string; scraped: string; match: boolean | null }[] = [];

  if (s.githubUrl) {
    const submittedLogin = (s.githubUrl.match(/github\.com\/([^/]+)/i)?.[1] ?? "").replace(/\/$/, "");
    rows.push({
      label: "GitHub username",
      submitted: submittedLogin || "—",
      scraped: ghData ? `@${ghData.login}` : gh?.status === "FAILED" ? "scrape failed" : "pending…",
      match: ghData ? submittedLogin.toLowerCase() === ghData.login.toLowerCase() : null,
    });
    rows.push({
      label: "Public repositories",
      submitted: "—",
      scraped: ghData ? String(ghData.publicRepos) : "—",
      match: null,
    });
    rows.push({
      label: "Contributions (1y)",
      submitted: "—",
      scraped: ghData ? String(ghData.contributionsLastYear) : "—",
      match: null,
    });
  }
  if (s.leetcodeUrl) {
    const submittedUser = s.leetcodeUrl.match(/leetcode\.com\/(?:u\/)?([^/?#]+)/i)?.[1] ?? "";
    rows.push({
      label: "LeetCode username",
      submitted: submittedUser || "—",
      scraped: lcData ? `@${lcData.username}` : lc?.status === "FAILED" ? "scrape failed" : "pending…",
      match: lcData ? submittedUser.toLowerCase() === lcData.username.toLowerCase() : null,
    });
    rows.push({
      label: "Problems solved",
      submitted: "—",
      scraped: lcData
        ? `${lcData.solvedTotal} (E${lcData.solvedEasy} / M${lcData.solvedMedium} / H${lcData.solvedHard})`
        : "—",
      match: null,
    });
    rows.push({
      label: "Global ranking",
      submitted: "—",
      scraped: lcData?.ranking !== null && lcData ? `#${fmtNumber(lcData.ranking)}` : "—",
      match: null,
    });
  }
  return rows;
}

export function StudentDetailModal({
  studentId,
  initialTab = "scores",
  onClose,
  onChanged,
}: {
  studentId: string;
  initialTab?: DetailTab;
  onClose: () => void;
  onChanged: () => void;
}) {
  const [tab, setTab] = useState<DetailTab>(initialTab);
  const [student, setStudent] = useState<StudentDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [scores, setScores] = useState<ScoreBreakdown>({
    academic: 0,
    github: 0,
    coding: 0,
    projects: 0,
    internship: 0,
    extras: 0,
  });
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [rescraping, setRescraping] = useState(false);
  const [savedFlash, setSavedFlash] = useState(false);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab, studentId]);

  useEffect(() => {
    let alive = true;
    async function load() {
      setLoading(true);
      try {
        const res = await fetch(`/api/students/${studentId}`, { cache: "no-store" });
        const body = await res.json();
        if (!res.ok) throw new Error(body?.error ?? "Failed to load student");
        if (!alive) return;
        setStudent(body.student);
        setScores({
          academic: body.student.scores.academic,
          github: body.student.scores.github,
          coding: body.student.scores.coding,
          projects: body.student.scores.projects,
          internship: body.student.scores.internship,
          extras: body.student.scores.extras,
        });
        setNote(body.student.coordinatorNote ?? "");
      } catch (e) {
        if (alive) setError((e as Error).message);
      } finally {
        if (alive) setLoading(false);
      }
    }
    load();
    return () => {
      alive = false;
    };
  }, [studentId]);

  const total = useMemo(
    () =>
      Math.min(
        100,
        Object.values(scores).reduce((a, b) => a + (Number.isFinite(b) ? b : 0), 0)
      ),
    [scores]
  );
  const rows = useMemo(() => (student ? diffRows(student) : []), [student]);

  const pendingScrapes =
    student?.scrapes.some((s) => s.status === "RUNNING" || s.status === "PENDING") ?? false;
  useEffect(() => {
    if (!pendingScrapes) return;
    const t = setInterval(async () => {
      try {
        const res = await fetch(`/api/students/${studentId}`, { cache: "no-store" });
        if (res.ok) {
          const body = await res.json();
          setStudent(body.student);
        }
      } catch {
        /* ignore transient errors */
      }
    }, 2500);
    return () => clearInterval(t);
  }, [pendingScrapes, studentId]);

  async function save(verify?: boolean) {
    if (!student) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/students/${student.id}/score`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          scores: {
            academic: Number(scores.academic),
            github: Number(scores.github),
            coding: Number(scores.coding),
            projects: Number(scores.projects),
            internship: Number(scores.internship),
            extras: Number(scores.extras),
          },
          coordinatorNote: note || undefined,
          ...(verify === undefined ? {} : { verify }),
        }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body?.error ?? "Failed to save scores");
      setStudent((prev) =>
        prev
          ? {
              ...body.student,
              documents: prev.documents,
              projectLinks: prev.projectLinks,
            }
          : body.student
      );
      setSavedFlash(true);
      setTimeout(() => setSavedFlash(false), 2500);
      onChanged();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function rescrape(platform?: "GITHUB" | "LEETCODE") {
    if (!student) return;
    setRescraping(true);
    try {
      await fetch(`/api/students/${student.id}/rescrape`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(platform ? { platform } : {}),
      });
      const res = await fetch(`/api/students/${student.id}`, { cache: "no-store" });
      if (res.ok) setStudent((await res.json()).student);
      onChanged();
    } finally {
      setRescraping(false);
    }
  }

  const docAudit = student ? auditStudentDocuments(student.documents) : null;
  const pendingReviewCount = student
    ? student.documents.filter((d) => d.status === "PENDING").length +
      student.projectLinks.filter((l) => l.status === "PENDING").length
    : 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/45 p-2 backdrop-blur-[1px] sm:p-6"
      role="dialog"
      aria-modal="true"
    >
      <div className="my-2 w-full max-w-4xl overflow-hidden rounded-lg border border-border bg-card shadow-xl sm:my-4">
        {/* Modal Header */}
        <div className="flex items-center justify-between gap-3 border-b border-border bg-muted/30 px-5 py-3.5">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-emerald-700 text-xs font-bold text-white dark:bg-emerald-600">
              {student ? student.fullName.charAt(0).toUpperCase() : <UserRound className="h-4 w-4" />}
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-semibold text-foreground">
                {student ? student.fullName : loading ? "Loading student record…" : "Student Details"}
              </h2>
              <p className="truncate font-mono text-[11px] text-muted-foreground">
                {student ? `${student.registerNumber} · ${student.email}` : ""}
                {student?.facultyAdvisor ? ` · FA: ${student.facultyAdvisor}` : ""}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {student && docAudit && (
              <div className="hidden items-center gap-1.5 sm:flex">
                <Badge variant={docAudit.isComplete ? "success" : "warning"}>
                  {docAudit.isComplete ? (
                    <CheckCircle2 className="h-3 w-3" />
                  ) : (
                    <AlertTriangle className="h-3 w-3" />
                  )}
                  <span>{docAudit.isComplete ? "Docs Complete" : docAudit.summaryText}</span>
                </Badge>
                <Badge variant={student.status === "VERIFIED" ? "success" : "warning"}>
                  {student.status === "VERIFIED" ? "Verified" : "Pending"}
                </Badge>
              </div>
            )}
            <Button
              variant="ghost"
              size="icon"
              aria-label="Close modal"
              onClick={onClose}
              className="h-8 w-8"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Navigation Tabs */}
        {student && (
          <div className="flex items-center gap-1 border-b border-border bg-card px-5 pt-2">
            <button
              type="button"
              onClick={() => setTab("scores")}
              className={cn(
                "inline-flex items-center gap-1.5 border-b-2 px-3 py-2 text-xs font-medium transition-colors",
                tab === "scores"
                  ? "border-emerald-700 text-emerald-800 dark:border-emerald-400 dark:text-emerald-300"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              )}
            >
              <LayoutList className="h-3.5 w-3.5" />
              <span>Overview &amp; Scoring</span>
            </button>
            <button
              type="button"
              onClick={() => setTab("documents")}
              className={cn(
                "inline-flex items-center gap-1.5 border-b-2 px-3 py-2 text-xs font-medium transition-colors",
                tab === "documents"
                  ? "border-emerald-700 text-emerald-800 dark:border-emerald-400 dark:text-emerald-300"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              )}
            >
              <FileCheck2 className="h-3.5 w-3.5" />
              <span>Documents &amp; Links</span>
              {pendingReviewCount > 0 && (
                <span className="rounded-full bg-amber-100 px-1.5 py-0.2 text-[10px] font-semibold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                  {pendingReviewCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setTab("coding")}
              className={cn(
                "inline-flex items-center gap-1.5 border-b-2 px-3 py-2 text-xs font-medium transition-colors",
                tab === "coding"
                  ? "border-emerald-700 text-emerald-800 dark:border-emerald-400 dark:text-emerald-300"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              )}
            >
              <Code2 className="h-3.5 w-3.5" />
              <span>Coding Profiles</span>
            </button>
          </div>
        )}

        {/* Body */}
        <div className="max-h-[75vh] space-y-5 overflow-y-auto p-5 scrollbar-thin">
          {error && (
            <div className="flex items-center gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {loading && (
            <div className="flex items-center justify-center gap-2 py-12 text-xs text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin text-emerald-700 dark:text-emerald-400" />
              <span>Loading student record…</span>
            </div>
          )}

          {student && tab === "scores" && (
            <div className="space-y-5">
              {/* Academic Snapshot */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-md border border-border bg-muted/30 p-3">
                  <p className="text-[11px] text-muted-foreground">10th Percentage</p>
                  <p className="tnum mt-0.5 text-base font-semibold text-foreground">
                    {fmtPct(student.tenthPercent)}
                  </p>
                </div>
                <div className="rounded-md border border-border bg-muted/30 p-3">
                  <p className="text-[11px] text-muted-foreground">12th Percentage</p>
                  <p className="tnum mt-0.5 text-base font-semibold text-foreground">
                    {fmtPct(student.twelfthPercent)}
                  </p>
                </div>
                <div className="rounded-md border border-border bg-muted/30 p-3">
                  <p className="text-[11px] text-muted-foreground">Degree CGPA</p>
                  <p className="tnum mt-0.5 text-base font-semibold text-foreground">
                    {student.cgpa.toFixed(2)} / 10
                  </p>
                </div>
                <div className="rounded-md border border-border bg-muted/30 p-3">
                  <p className="text-[11px] text-muted-foreground">Current Rank</p>
                  <p className="tnum mt-0.5 text-base font-semibold text-emerald-700 dark:text-emerald-400">
                    {student.rank !== null ? `#${student.rank}` : "Unranked"}
                  </p>
                </div>
              </div>

              {/* Score Entry */}
              <div className="rounded-lg border border-border bg-muted/20 p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-semibold text-foreground">
                      Placement Score Entry (100 Marks)
                    </h3>
                    <p className="text-[11px] text-muted-foreground">
                      Adjust component marks within official rubric caps and save or verify.
                    </p>
                  </div>
                  <div className="flex items-baseline gap-1 rounded-md border border-border bg-card px-3 py-1.5">
                    <span className="tnum text-lg font-bold text-emerald-700 dark:text-emerald-400">
                      {total.toFixed(1)}
                    </span>
                    <span className="text-[11px] text-muted-foreground">/ 100</span>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {SCORE_FIELDS.map((f) => (
                    <div
                      key={f.key}
                      className="space-y-1.5 rounded-md border border-border bg-card p-3"
                    >
                      <div className="flex items-center justify-between">
                        <Label className="text-xs font-semibold">{f.label}</Label>
                        <span className="tnum text-[11px] text-muted-foreground">
                          Max {f.cap}
                        </span>
                      </div>
                      <Input
                        type="number"
                        min={0}
                        max={f.cap}
                        step="0.5"
                        value={String(scores[f.key])}
                        onChange={(e) => {
                          const v =
                            e.target.value === ""
                              ? 0
                              : Math.min(f.cap, Math.max(0, Number(e.target.value)));
                          setScores((s) => ({ ...s, [f.key]: v }));
                        }}
                      />
                      <p className="text-[10px] leading-snug text-muted-foreground">{f.hint}</p>
                    </div>
                  ))}
                </div>

                {/* Rubric Reference */}
                <details className="mt-3 rounded-md border border-border bg-card p-3 text-xs">
                  <summary className="cursor-pointer font-medium text-emerald-700 hover:underline dark:text-emerald-400">
                    View Official 13-Criteria SRM Rubric Split-Up
                  </summary>
                  <div className="mt-2.5 divide-y divide-border border-t border-border pt-2">
                    {SRM_OFFICIAL_METRICS.map((m, idx) => (
                      <div
                        key={m.id}
                        className="grid grid-cols-1 gap-1 py-2 text-[11px] sm:grid-cols-12"
                      >
                        <div className="font-medium text-foreground sm:col-span-4">
                          {idx + 1}. {m.name}
                        </div>
                        <div className="tnum font-semibold text-emerald-700 dark:text-emerald-400 sm:col-span-2">
                          {m.allottedMarks} M
                        </div>
                        <div className="text-muted-foreground sm:col-span-6">{m.splitUp}</div>
                      </div>
                    ))}
                  </div>
                </details>

                {/* Note & Actions */}
                <div className="mt-4 space-y-3 border-t border-border pt-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="coord-note">Coordinator Note (Optional)</Label>
                    <Input
                      id="coord-note"
                      placeholder="Add verification comments or feedback for the student…"
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => save(false)}
                      disabled={saving}
                    >
                      Save as Pending
                    </Button>
                    <Button size="sm" onClick={() => save(true)} disabled={saving}>
                      {saving ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <ShieldCheck className="h-3.5 w-3.5" />
                      )}
                      <span>Save &amp; Verify Candidate</span>
                    </Button>
                    {savedFlash && <Badge variant="success">Saved &amp; ranks updated</Badge>}
                  </div>
                </div>
              </div>
            </div>
          )}

          {student && tab === "documents" && (
            <div className="space-y-5">
              <VerificationPanel
                documents={student.documents}
                links={student.projectLinks}
                onChanged={async () => {
                  const res = await fetch(`/api/students/${studentId}`, { cache: "no-store" });
                  if (res.ok) setStudent((await res.json()).student);
                  onChanged();
                }}
              />

              {student.proofUrls.length > 0 && (
                <div className="rounded-lg border border-border bg-muted/20 p-4">
                  <h4 className="mb-2 text-xs font-semibold text-foreground">
                    Additional Submitted Proof Links
                  </h4>
                  <ul className="grid gap-2 sm:grid-cols-2">
                    {student.proofUrls.map((p, i) => (
                      <li key={i} className="rounded-md border border-border bg-card px-3 py-2 text-xs">
                        <span className="font-medium text-foreground">{p.label}: </span>
                        <a
                          href={p.url}
                          target="_blank"
                          rel="noreferrer noopener"
                          className="break-all font-mono text-emerald-700 hover:underline dark:text-emerald-400"
                        >
                          {p.url}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {student && tab === "coding" && (
            <div className="space-y-5">
              {rows.length > 0 && (
                <div>
                  <div className="mb-2.5 flex items-center justify-between">
                    <h3 className="text-xs font-semibold text-foreground">
                      Submitted Handles vs Live Scraped Data
                    </h3>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => rescrape()}
                      disabled={rescraping}
                    >
                      {rescraping ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <RefreshCw className="h-3.5 w-3.5" />
                      )}
                      <span>Re-scrape Profiles</span>
                    </Button>
                  </div>
                  <div className="overflow-x-auto rounded-lg border border-border">
                    <table className="portal-table">
                      <thead>
                        <tr>
                          <th>Metric</th>
                          <th>Submitted</th>
                          <th>Scraped (Live)</th>
                          <th>Match</th>
                        </tr>
                      </thead>
                      <tbody>
                        {rows.map((r) => (
                          <tr key={r.label}>
                            <td className="font-medium">{r.label}</td>
                            <td className="text-muted-foreground">{r.submitted}</td>
                            <td className="tnum">{r.scraped}</td>
                            <td>
                              {r.match === null ? (
                                <span className="text-muted-foreground">—</span>
                              ) : r.match ? (
                                <Badge variant="success">Match</Badge>
                              ) : (
                                <Badge variant="destructive">Mismatch</Badge>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {student.scrapes.some((s) => s.error) && (
                    <p className="mt-2 text-[11px] text-muted-foreground">
                      {student.scrapes
                        .filter((s) => s.error)
                        .map((s) => `${s.platform}: ${s.error} (${timeAgo(s.finishedAt)})`)
                        .join(" · ")}
                    </p>
                  )}
                </div>
              )}

              <div className="grid gap-4 lg:grid-cols-2">
                {(() => {
                  const gh = student.scrapes.find((s) => s.platform === "GITHUB");
                  const lc = student.scrapes.find((s) => s.platform === "LEETCODE");
                  const ghData = gh?.data && "publicRepos" in gh.data ? gh.data : null;
                  const lcData = lc?.data && "solvedTotal" in lc.data ? lc.data : null;
                  return (
                    <>
                      {ghData ? (
                        <GithubCard data={ghData} />
                      ) : (
                        <div className="rounded-lg border border-border bg-muted/20 p-5 text-xs text-muted-foreground">
                          {gh?.status === "RUNNING" || gh?.status === "PENDING"
                            ? "GitHub scrape in progress…"
                            : student.githubUrl
                            ? `GitHub scrape failed: ${gh?.error ?? "unknown error"}`
                            : "No GitHub profile provided."}
                        </div>
                      )}
                      {lcData ? (
                        <LeetcodeCard data={lcData} />
                      ) : (
                        <div className="rounded-lg border border-border bg-muted/20 p-5 text-xs text-muted-foreground">
                          {lc?.status === "RUNNING" || lc?.status === "PENDING"
                            ? "LeetCode scrape in progress…"
                            : student.leetcodeUrl
                            ? `LeetCode scrape failed: ${lc?.error ?? "unknown error"}`
                            : "No LeetCode profile provided."}
                        </div>
                      )}
                    </>
                  );
                })()}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
