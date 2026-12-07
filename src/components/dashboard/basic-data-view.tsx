"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ClipboardList,
  Clock,
  Download,
  Loader2,
  RefreshCw,
  Search,
  Users,
} from "lucide-react";
import { Badge, Button, Input } from "@/components/ui";

interface BasicDataRow {
  id: string;
  registerNumber: string;
  fullName: string;
  dob: string | null;
  email: string;
  personalEmail: string | null;
  mobileNumber: string | null;
  alternateMobileNumber: string | null;
  tenthPercent: number;
  twelfthPercent: number;
  cgpa: number;
  sgpaSem3: number;
  department: string | null;
  specialization: string | null;
  section: string | null;
  facultyAdvisor: string | null;
  facultyAdvisorEmail: string | null;
  facultyAdvisorMobile: string | null;
  basicDataCompletedAt: string | null;
  updatedAt: string;
}

export function BasicDataView() {
  const [rows, setRows] = useState<BasicDataRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "SUBMITTED" | "PENDING">("ALL");
  const [deptFilter, setDeptFilter] = useState("ALL");

  async function loadData() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/students/basic-data", { cache: "no-store" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Failed to load student basic data.");
      }
      setRows(Array.isArray(data.students) ? data.students : []);
    } catch (err) {
      setError((err as Error).message || "Failed to load student basic data.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadData();
  }, []);

  const departments = useMemo(() => {
    const set = new Set<string>();
    for (const r of rows) {
      if (r.department && r.department.trim()) set.add(r.department.trim());
    }
    return Array.from(set).sort();
  }, [rows]);

  const stats = useMemo(() => {
    const total = rows.length;
    const submitted = rows.filter((r) => !!r.basicDataCompletedAt).length;
    return { total, submitted, pending: total - submitted };
  }, [rows]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (statusFilter === "SUBMITTED" && !r.basicDataCompletedAt) return false;
      if (statusFilter === "PENDING" && r.basicDataCompletedAt) return false;
      if (deptFilter !== "ALL" && (r.department || "") !== deptFilter) return false;
      if (!q) return true;
      return (
        r.registerNumber.toLowerCase().includes(q) ||
        r.fullName.toLowerCase().includes(q) ||
        r.email.toLowerCase().includes(q) ||
        (r.personalEmail || "").toLowerCase().includes(q) ||
        (r.department || "").toLowerCase().includes(q) ||
        (r.specialization || "").toLowerCase().includes(q) ||
        (r.facultyAdvisor || "").toLowerCase().includes(q) ||
        (r.section || "").toLowerCase().includes(q)
      );
    });
  }, [rows, search, statusFilter, deptFilter]);

  return (
    <div className="space-y-5">
      {/* Top Toolbar */}
      <div className="flex flex-col gap-3 border-b border-[#e2ded5] pb-4 dark:border-[#262f3c] sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="mb-1.5">
            <Link
              href="/coordinator/dashboard"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5c6470] hover:text-[#1c2024] dark:text-[#94a3b8] dark:hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Coordinator Dashboard</span>
            </Link>
          </div>
          <div className="inline-flex items-center gap-1.5 rounded border border-[#d6cfc0] bg-white px-2.5 py-0.5 text-xs font-semibold text-[#1c2024] dark:border-[#323d4c] dark:bg-[#1b222c] dark:text-[#f0ede6]">
            <ClipboardList className="h-3.5 w-3.5 text-[#165b33] dark:text-[#78d69f]" />
            <span>Coordinator &amp; Super Admin View</span>
          </div>
          <h1 className="mt-2 text-xl font-bold tracking-tight text-[#1c2024] dark:text-white sm:text-2xl">
            Student Basic Data &amp; FA Details (2025–2029)
          </h1>
          <p className="mt-0.5 text-xs text-[#5c6470] dark:text-[#94a3b8]">
            Consolidated view of student basic data, 3rd Semester CGPA, and Faculty Advisor details sorted by Registration Number.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => void loadData()}
            disabled={loading}
            className="h-8 gap-1.5 text-xs"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </Button>
          <a
            href="/api/students/basic-data/export"
            className="inline-flex h-8 items-center gap-1.5 rounded-md bg-[#165b33] px-3 text-xs font-semibold text-white transition hover:bg-[#124929]"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Download Excel</span>
          </a>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-lg border border-[#e2ded5] bg-white p-4 dark:border-[#262f3c] dark:bg-[#1b222c]">
          <div className="flex items-center justify-between text-xs text-[#5c6470] dark:text-[#94a3b8]">
            <span>Total Students</span>
            <Users className="h-4 w-4 text-[#165b33] dark:text-[#78d69f]" />
          </div>
          <p className="mt-1 text-2xl font-bold text-[#1c2024] dark:text-white">
            {stats.total}
          </p>
        </div>
        <div className="rounded-lg border border-[#b8ddc4] bg-[#eaf4ed] p-4 dark:border-[#265335] dark:bg-[#133822]">
          <div className="flex items-center justify-between text-xs text-[#165b33] dark:text-[#78d69f]">
            <span>Basic Data Submitted</span>
            <CheckCircle2 className="h-4 w-4" />
          </div>
          <p className="mt-1 text-2xl font-bold text-[#165b33] dark:text-[#78d69f]">
            {stats.submitted}
          </p>
        </div>
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-4">
          <div className="flex items-center justify-between text-xs text-amber-700 dark:text-amber-300">
            <span>Pending Submission</span>
            <Clock className="h-4 w-4" />
          </div>
          <p className="mt-1 text-2xl font-bold text-amber-700 dark:text-amber-300">
            {stats.pending}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-lg border border-[#e2ded5] bg-white p-3.5 dark:border-[#262f3c] dark:bg-[#1b222c] sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[#9ca3af]" />
          <Input
            placeholder="Search by Reg No, Name, Email, Department, FA..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-8 pl-8 text-xs"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as "ALL" | "SUBMITTED" | "PENDING")}
            className="h-8 rounded-md border border-[#ded9ce] bg-white px-2.5 text-xs text-[#1c2024] dark:border-[#2a3341] dark:bg-[#161c24] dark:text-white"
          >
            <option value="ALL">All Status ({stats.total})</option>
            <option value="SUBMITTED">Submitted ({stats.submitted})</option>
            <option value="PENDING">Pending ({stats.pending})</option>
          </select>

          <select
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            className="h-8 max-w-[240px] rounded-md border border-[#ded9ce] bg-white px-2.5 text-xs text-[#1c2024] dark:border-[#2a3341] dark:bg-[#161c24] dark:text-white"
          >
            <option value="ALL">All Departments</option>
            {departments.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-3 text-xs text-red-700 dark:text-red-300">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Table */}
      <div className="overflow-hidden rounded-lg border border-[#e2ded5] bg-white dark:border-[#262f3c] dark:bg-[#1b222c]">
        {loading ? (
          <div className="flex items-center justify-center p-12 text-xs text-[#5c6470] dark:text-[#94a3b8]">
            <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#165b33]" />
            Loading student basic data…
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center text-xs text-[#5c6470] dark:text-[#94a3b8]">
            No student records match your current filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#e2ded5] bg-[#faf8f4] text-[11px] font-semibold uppercase tracking-wider text-[#5c6470] dark:border-[#262f3c] dark:bg-[#161c24] dark:text-[#94a3b8]">
                  <th className="px-3 py-2.5">#</th>
                  <th className="px-3 py-2.5">Reg. No</th>
                  <th className="px-3 py-2.5">Full Name</th>
                  <th className="px-3 py-2.5">DOB</th>
                  <th className="px-3 py-2.5">SRMIST Email</th>
                  <th className="px-3 py-2.5">Personal Email</th>
                  <th className="px-3 py-2.5">Mobile</th>
                  <th className="px-3 py-2.5">Alt / Parent Mobile</th>
                  <th className="px-3 py-2.5 text-right">10th %</th>
                  <th className="px-3 py-2.5 text-right">12th %</th>
                  <th className="px-3 py-2.5 text-right">CGPA</th>
                  <th className="px-3 py-2.5">Department</th>
                  <th className="px-3 py-2.5">Specialization</th>
                  <th className="px-3 py-2.5">Section</th>
                  <th className="px-3 py-2.5">Faculty Advisor</th>
                  <th className="px-3 py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ece8df] dark:divide-[#262f3c]">
                {filtered.map((r, i) => (
                  <tr
                    key={r.id}
                    className="hover:bg-[#faf8f4] dark:hover:bg-[#232b36]/50"
                  >
                    <td className="px-3 py-2 text-[#6b7280]">{i + 1}</td>
                    <td className="px-3 py-2 font-mono font-semibold text-[#1c2024] dark:text-white whitespace-nowrap">
                      {r.registerNumber}
                    </td>
                    <td className="px-3 py-2 font-medium text-[#1c2024] dark:text-white whitespace-nowrap">
                      {r.fullName}
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap text-[#474f5a] dark:text-[#cbd5e1]">
                      {r.dob || "—"}
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap text-[#474f5a] dark:text-[#cbd5e1]">
                      {r.email}
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap text-[#474f5a] dark:text-[#cbd5e1]">
                      {r.personalEmail || "—"}
                    </td>
                    <td className="px-3 py-2 font-mono whitespace-nowrap text-[#474f5a] dark:text-[#cbd5e1]">
                      {r.mobileNumber || "—"}
                    </td>
                    <td className="px-3 py-2 font-mono whitespace-nowrap text-[#474f5a] dark:text-[#cbd5e1]">
                      {r.alternateMobileNumber || "—"}
                    </td>
                    <td className="px-3 py-2 text-right font-mono">
                      {Number(r.tenthPercent || 0).toFixed(2)}
                    </td>
                    <td className="px-3 py-2 text-right font-mono">
                      {Number(r.twelfthPercent || 0).toFixed(2)}
                    </td>
                    <td className="px-3 py-2 text-right font-mono font-semibold text-[#165b33] dark:text-[#78d69f]">
                      {Number(r.cgpa || 0).toFixed(2)}
                    </td>
                    <td className="px-3 py-2 min-w-[200px] text-[#474f5a] dark:text-[#cbd5e1]">
                      {r.department || "—"}
                    </td>
                    <td className="px-3 py-2 min-w-[200px] text-[#474f5a] dark:text-[#cbd5e1]">
                      {r.specialization || "—"}
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap text-[#474f5a] dark:text-[#cbd5e1]">
                      {r.section || "—"}
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap text-[#474f5a] dark:text-[#cbd5e1]">
                      <div>{r.facultyAdvisor || "—"}</div>
                      {(r.facultyAdvisorEmail || r.facultyAdvisorMobile) && (
                        <div className="text-[10px] text-[#6b7280] dark:text-[#94a3b8]">
                          {[r.facultyAdvisorEmail, r.facultyAdvisorMobile]
                            .filter(Boolean)
                            .join(" · ")}
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap">
                      {r.basicDataCompletedAt ? (
                        <Badge variant="success" className="text-[10px]">
                          Submitted
                        </Badge>
                      ) : (
                        <Badge variant="warning" className="text-[10px]">
                          Pending
                        </Badge>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
