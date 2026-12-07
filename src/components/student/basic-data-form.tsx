"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Info,
  Loader2,
  Lock,
} from "lucide-react";
import { Button, Input, Label, Badge } from "@/components/ui";
import type { StudentDto } from "@/lib/types";

type FieldErrors = Record<string, string>;

const DEPARTMENT_SUGGESTIONS = [
  "Computer Science and Engineering",
  "Computing Technologies",
  "Networking and Communications",
  "Computational Intelligence",
  "Data Science and Business Systems",
  "Electronics and Communication Engineering",
  "Electrical and Electronics Engineering",
  "Information Technology",
  "Mechanical Engineering",
  "Civil Engineering",
  "Biotechnology",
];

const SPECIALIZATION_SUGGESTIONS = [
  "Core",
  "Artificial Intelligence and Machine Learning",
  "Data Science",
  "Cyber Security",
  "Cloud Computing",
  "Software Engineering",
  "Internet of Things",
  "Computer Science and Business Systems",
  "Big Data Analytics",
  "Gaming Technology",
  "Blockchain Technology",
];

const initialForm = {
  registerNumber: "",
  fullName: "",
  dob: "",
  email: "",
  personalEmail: "",
  mobileNumber: "",
  alternateMobileNumber: "",
  tenthPercent: "",
  twelfthPercent: "",
  cgpa: "",
  sgpaSem3: "",
  department: "",
  specialization: "",
  section: "",
  facultyAdvisor: "",
  facultyAdvisorEmail: "",
  facultyAdvisorMobile: "",
  password: "",
  confirmPassword: "",
};

export function BasicDataForm({ locked = false }: { locked?: boolean }) {
  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [topError, setTopError] = useState<string | null>(null);
  const [result, setResult] = useState<{ student: StudentDto; message: string } | null>(null);
  const [hasProfile, setHasProfile] = useState(false);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [sessionUser, setSessionUser] = useState<{
    fullName: string;
    email: string;
    role: string;
  } | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/api/auth/login").then((r) => r.json()).catch(() => null),
      fetch("/api/me/submission").then((r) => (r.ok ? r.json() : null)).catch(() => null),
    ])
      .then(([authBody, subBody]) => {
        if (!active) return;
        if (authBody?.user) {
          setSessionUser({
            fullName: authBody.user.fullName,
            email: authBody.user.email,
            role: authBody.user.role,
          });
        }
        const s = subBody?.student as StudentDto | undefined;
        if (s) {
          setHasProfile(true);
          setForm((f) => ({
            ...f,
            registerNumber: s.registerNumber || f.registerNumber,
            fullName: s.fullName || f.fullName,
            dob: s.dob || f.dob,
            email: s.email || f.email,
            personalEmail: s.personalEmail || f.personalEmail,
            mobileNumber: s.mobileNumber || f.mobileNumber,
            alternateMobileNumber: s.alternateMobileNumber || f.alternateMobileNumber,
            tenthPercent: s.tenthPercent ? String(s.tenthPercent) : f.tenthPercent,
            twelfthPercent: s.twelfthPercent ? String(s.twelfthPercent) : f.twelfthPercent,
            cgpa: s.cgpa ? String(s.cgpa) : f.cgpa,
            sgpaSem3: s.sgpaSem3 ? String(s.sgpaSem3) : f.sgpaSem3,
            department: s.department || f.department,
            specialization: s.specialization || f.specialization,
            section: s.section || f.section,
            facultyAdvisor: s.facultyAdvisor || f.facultyAdvisor,
            facultyAdvisorEmail: s.facultyAdvisorEmail || f.facultyAdvisorEmail,
            facultyAdvisorMobile: s.facultyAdvisorMobile || f.facultyAdvisorMobile,
          }));
        } else if (authBody?.user) {
          setForm((f) => ({
            ...f,
            fullName: authBody.user.fullName || f.fullName,
            email: authBody.user.email || f.email,
          }));
        }
      })
      .finally(() => {
        if (active) setLoadingProfile(false);
      });

    return () => {
      active = false;
    };
  }, []);

  function updateField<K extends keyof typeof initialForm>(key: K, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  }

  function validateClient(): FieldErrors {
    const e: FieldErrors = {};
    const reg = form.registerNumber.trim().toUpperCase();
    if (!reg.startsWith("RA") || reg.length < 6) {
      e.registerNumber = "Registration number must start with capital letters RA";
    }
    if (form.fullName.trim().length < 3) {
      e.fullName = "Enter your Full Name as per College Records";
    }
    if (!/^\d{2}-\d{2}-\d{4}$/.test(form.dob.trim())) {
      e.dob = "DOB format must be DD-MM-YYYY (e.g. 15-08-2007)";
    }
    if (!form.email.trim().toLowerCase().endsWith("@srmist.edu.in")) {
      e.email = "SRMIST mail ID must end with @srmist.edu.in";
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.personalEmail.trim())) {
      e.personalEmail = "Valid Personal Email ID is mandatory";
    }
    const mob = form.mobileNumber.replace(/\D/g, "");
    if (mob.length !== 10 && !(mob.length === 12 && mob.startsWith("91"))) {
      e.mobileNumber = "Enter a valid 10-digit mobile number";
    }
    const altMob = form.alternateMobileNumber.replace(/\D/g, "");
    if (altMob.length !== 10 && !(altMob.length === 12 && altMob.startsWith("91"))) {
      e.alternateMobileNumber = "Alternate / Parent mobile number is mandatory (10 digits)";
    }
    for (const [k, label] of [
      ["tenthPercent", "10th percentage"],
      ["twelfthPercent", "12th percentage"],
    ] as const) {
      const raw = form[k].trim();
      if (!raw || raw.includes("%")) {
        e[k] = `${label} must be numeric only (do not put % symbol)`;
      } else {
        const n = Number(raw);
        if (!Number.isFinite(n) || n < 0 || n > 100) {
          e[k] = `${label} must be between 0 and 100`;
        } else if (!/^\d{1,3}(\.\d{1,2})?$/.test(raw)) {
          e[k] = `${label} must be correct up to 2 decimal places`;
        }
      }
    }
    const cgpaRaw = form.cgpa.trim();
    const cgpaNum = Number(cgpaRaw);
    if (!cgpaRaw || !Number.isFinite(cgpaNum) || cgpaNum <= 0 || cgpaNum > 10) {
      e.cgpa = "CGPA till 3rd Semester is mandatory (0.01 – 10.00)";
    } else if (!/^\d{1,2}(\.\d{1,2})?$/.test(cgpaRaw)) {
      e.cgpa = "CGPA must be correct up to 2 decimal places";
    }
    if (form.sgpaSem3.trim()) {
      const s3 = Number(form.sgpaSem3.trim());
      if (!Number.isFinite(s3) || s3 < 0 || s3 > 10 || !/^\d{1,2}(\.\d{1,2})?$/.test(form.sgpaSem3.trim())) {
        e.sgpaSem3 = "3rd Sem SGPA must be between 0 and 10 (up to 2 decimal places)";
      }
    }
    if (form.department.trim().length < 8) {
      e.department = "Write full Department name (no abbreviations like CSE/ECE)";
    }
    if (form.specialization.trim().length < 4) {
      e.specialization = "Write full Specialization name (no abbreviations like AIML/DS)";
    }
    if (form.facultyAdvisor.trim().length < 3) {
      e.facultyAdvisor = "Faculty Advisor (FA) name is mandatory";
    }
    if (!hasProfile && form.password) {
      if (form.password.length < 8) {
        e.password = "Password must be at least 8 characters";
      } else if (form.password !== form.confirmPassword) {
        e.confirmPassword = "Passwords do not match";
      }
    }
    return e;
  }

  async function handleSubmit(ev: React.FormEvent) {
    ev.preventDefault();
    setTopError(null);
    const clientErrors = validateClient();
    if (Object.keys(clientErrors).length > 0) {
      setErrors(clientErrors);
      setTopError("Please review the highlighted fields below.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/students/basic-data", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          registerNumber: form.registerNumber.trim().toUpperCase(),
          fullName: form.fullName.trim(),
          dob: form.dob.trim(),
          email: form.email.trim().toLowerCase(),
          personalEmail: form.personalEmail.trim().toLowerCase(),
          mobileNumber: form.mobileNumber.trim(),
          alternateMobileNumber: form.alternateMobileNumber.trim(),
          tenthPercent: form.tenthPercent.trim(),
          twelfthPercent: form.twelfthPercent.trim(),
          cgpa: form.cgpa.trim(),
          sgpaSem3: form.sgpaSem3.trim() || undefined,
          department: form.department.trim(),
          specialization: form.specialization.trim(),
          section: form.section.trim(),
          facultyAdvisor: form.facultyAdvisor.trim(),
          facultyAdvisorEmail: form.facultyAdvisorEmail.trim(),
          facultyAdvisorMobile: form.facultyAdvisorMobile.trim(),
          password: !hasProfile && form.password ? form.password : undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (data.fieldErrors) setErrors(data.fieldErrors);
        setTopError(data.error || "Could not save your details.");
        return;
      }
      setResult({ student: data.student, message: data.message });
      setHasProfile(true);
    } catch {
      setTopError("Network error while saving. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (loadingProfile) {
    return (
      <div className="flex items-center justify-center rounded-xl border border-[#e2ded5] bg-white p-10 dark:border-[#262f3c] dark:bg-[#1b222c]">
        <Loader2 className="h-5 w-5 animate-spin text-[#165b33]" />
        <span className="ml-2 text-xs text-[#5c6470] dark:text-[#94a3b8]">
          Loading your existing profile…
        </span>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Constraints / Instructions Banner */}
      <div className="rounded-xl border border-[#d6cfc0] bg-[#faf8f4] p-4 dark:border-[#2a3341] dark:bg-[#161c24]">
        <div className="flex items-start gap-2.5">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#165b33] dark:text-[#78d69f]" />
          <div className="space-y-2 text-xs text-[#3f4650] dark:text-[#cbd5e1]">
            <p className="font-semibold text-[#1c2024] dark:text-white">
              Mandatory Guidelines — II Year (2025–2029) Student Basic Data &amp; FA Details
            </p>
            <ul className="grid gap-1 sm:grid-cols-2 list-disc pl-4 text-[11px] leading-relaxed">
              <li>Registration number must start with capital letters <strong>RA</strong>.</li>
              <li>Full Name strictly as per College Records.</li>
              <li>DOB format must be <strong>DD-MM-YYYY</strong>.</li>
              <li>SRMIST mail ID must end with <strong>@srmist.edu.in</strong>.</li>
              <li>Personal Email ID is mandatory.</li>
              <li>Alternate mobile number is mandatory (Father/Mother if unavailable).</li>
              <li>10th &amp; 12th marks in Percentage only (do not put <code>%</code> symbol).</li>
              <li><strong>CGPA till 3rd Semester</strong> must be updated (up to 2 decimal places).</li>
              <li>Department &amp; Specialization must be written <strong>in full</strong> (no abbreviations).</li>
              <li>Submit &amp; verify with Faculty Advisor on or before <strong>08-01-2027 (Friday)</strong>.</li>
            </ul>
          </div>
        </div>
      </div>

      {!sessionUser && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-sky-500/30 bg-sky-500/10 px-4 py-3 text-xs">
          <p className="text-[#1c2024] dark:text-slate-200">
            Already have a Placement Matrix account? Log in to pre-fill your existing details.
          </p>
          <Link href="/login">
            <Button variant="outline" size="sm" className="h-7 text-xs">
              Sign in first
            </Button>
          </Link>
        </div>
      )}

      {result && (
        <div className="rounded-xl border border-[#b8ddc4] bg-[#eaf4ed] p-4 dark:border-[#265335] dark:bg-[#133822]">
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#165b33] dark:text-[#78d69f]" />
            <div className="flex-1 space-y-2">
              <p className="text-sm font-bold text-[#165b33] dark:text-[#78d69f]">
                {result.message}
              </p>
              <p className="text-xs text-[#2d4a38] dark:text-[#b8ddc4]">
                Recorded for <strong>{result.student.fullName}</strong> ({result.student.registerNumber}) — CGPA:{" "}
                <strong>{result.student.cgpa.toFixed(2)}</strong> · Department:{" "}
                <strong>{result.student.department}</strong> ({result.student.specialization}).
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                <Link href="/my-submission">
                  <Button size="sm" className="h-8 gap-1.5 bg-[#165b33] text-xs text-white hover:bg-[#124929]">
                    <span>Go to Student Dashboard</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {topError && (
        <div className="flex items-start gap-2.5 rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-3 text-xs text-red-700 dark:text-red-300">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{topError}</span>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="space-y-6 rounded-xl border border-[#e2ded5] bg-white p-5 shadow-sm dark:border-[#262f3c] dark:bg-[#1b222c] sm:p-6"
      >
        {/* Section 1: Student Identity & Contact */}
        <div>
          <div className="mb-3 flex items-center justify-between border-b border-[#ece8df] pb-2 dark:border-[#2a3341]">
            <div className="flex items-center gap-2">
              <ClipboardList className="h-4 w-4 text-[#165b33] dark:text-[#78d69f]" />
              <h2 className="text-sm font-bold text-[#1c2024] dark:text-white">
                1. Student Identity &amp; Contact Details
              </h2>
            </div>
            {hasProfile && (
              <Badge variant="success" className="text-[10px]">
                Profile Linked
              </Badge>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="registerNumber">
                Registration Number <span className="text-red-500">*</span>
              </Label>
              <div className="relative mt-1">
                <Input
                  id="registerNumber"
                  placeholder="RA2511003010001"
                  value={form.registerNumber}
                  onChange={(e) => updateField("registerNumber", e.target.value.toUpperCase())}
                  disabled={locked || hasProfile}
                  className={errors.registerNumber ? "border-red-500" : ""}
                />
                {hasProfile && (
                  <Lock className="pointer-events-none absolute right-2.5 top-2.5 h-3.5 w-3.5 text-[#9ca3af]" />
                )}
              </div>
              <p className="mt-1 text-[11px] text-[#6b7280] dark:text-[#94a3b8]">
                Must start with capital letters <strong>RA</strong>
              </p>
              {errors.registerNumber && (
                <p className="mt-0.5 text-[11px] text-red-500">{errors.registerNumber}</p>
              )}
            </div>

            <div>
              <Label htmlFor="fullName">
                Full Name (as per College Records) <span className="text-red-500">*</span>
              </Label>
              <Input
                id="fullName"
                placeholder="e.g. Aarav Sharma"
                value={form.fullName}
                onChange={(e) => updateField("fullName", e.target.value)}
                disabled={locked}
                className={`mt-1 ${errors.fullName ? "border-red-500" : ""}`}
              />
              {errors.fullName && (
                <p className="mt-0.5 text-[11px] text-red-500">{errors.fullName}</p>
              )}
            </div>

            <div>
              <Label htmlFor="dob">
                Date of Birth (DD-MM-YYYY) <span className="text-red-500">*</span>
              </Label>
              <Input
                id="dob"
                placeholder="DD-MM-YYYY (e.g. 15-08-2007)"
                value={form.dob}
                onChange={(e) => updateField("dob", e.target.value)}
                disabled={locked}
                className={`mt-1 ${errors.dob ? "border-red-500" : ""}`}
              />
              {errors.dob && (
                <p className="mt-0.5 text-[11px] text-red-500">{errors.dob}</p>
              )}
            </div>

            <div>
              <Label htmlFor="email">
                SRMIST Mail ID <span className="text-red-500">*</span>
              </Label>
              <div className="relative mt-1">
                <Input
                  id="email"
                  type="email"
                  placeholder="netid@srmist.edu.in"
                  value={form.email}
                  onChange={(e) => updateField("email", e.target.value)}
                  disabled={locked || hasProfile}
                  className={errors.email ? "border-red-500" : ""}
                />
                {hasProfile && (
                  <Lock className="pointer-events-none absolute right-2.5 top-2.5 h-3.5 w-3.5 text-[#9ca3af]" />
                )}
              </div>
              {errors.email && (
                <p className="mt-0.5 text-[11px] text-red-500">{errors.email}</p>
              )}
            </div>

            <div>
              <Label htmlFor="personalEmail">
                Personal Email ID <span className="text-red-500">*</span>
              </Label>
              <Input
                id="personalEmail"
                type="email"
                placeholder="yourname@gmail.com"
                value={form.personalEmail}
                onChange={(e) => updateField("personalEmail", e.target.value)}
                disabled={locked}
                className={`mt-1 ${errors.personalEmail ? "border-red-500" : ""}`}
              />
              {errors.personalEmail && (
                <p className="mt-0.5 text-[11px] text-red-500">{errors.personalEmail}</p>
              )}
            </div>

            <div>
              <Label htmlFor="mobileNumber">
                Student Mobile Number <span className="text-red-500">*</span>
              </Label>
              <Input
                id="mobileNumber"
                type="tel"
                placeholder="10-digit mobile number"
                value={form.mobileNumber}
                onChange={(e) => updateField("mobileNumber", e.target.value)}
                disabled={locked}
                className={`mt-1 ${errors.mobileNumber ? "border-red-500" : ""}`}
              />
              {errors.mobileNumber && (
                <p className="mt-0.5 text-[11px] text-red-500">{errors.mobileNumber}</p>
              )}
            </div>

            <div className="sm:col-span-2">
              <Label htmlFor="alternateMobileNumber">
                Alternate Mobile Number (Father / Mother if unavailable){" "}
                <span className="text-red-500">*</span>
              </Label>
              <Input
                id="alternateMobileNumber"
                type="tel"
                placeholder="10-digit alternate or Father / Mother mobile number"
                value={form.alternateMobileNumber}
                onChange={(e) => updateField("alternateMobileNumber", e.target.value)}
                disabled={locked}
                className={`mt-1 ${errors.alternateMobileNumber ? "border-red-500" : ""}`}
              />
              {errors.alternateMobileNumber && (
                <p className="mt-0.5 text-[11px] text-red-500">{errors.alternateMobileNumber}</p>
              )}
            </div>
          </div>
        </div>

        {/* Section 2: Academic Marks (Till 3rd Semester) */}
        <div>
          <div className="mb-3 border-b border-[#ece8df] pb-2 dark:border-[#2a3341]">
            <h2 className="text-sm font-bold text-[#1c2024] dark:text-white">
              2. Academic Marks &amp; 3rd Semester CGPA
            </h2>
            <p className="text-[11px] text-[#6b7280] dark:text-[#94a3b8]">
              10th, 12th percentage (without % symbol) and CGPA must be accurate up to 2 decimal places.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <Label htmlFor="tenthPercent">
                10th Percentage <span className="text-red-500">*</span>
              </Label>
              <Input
                id="tenthPercent"
                placeholder="e.g. 92.40"
                value={form.tenthPercent}
                onChange={(e) => updateField("tenthPercent", e.target.value)}
                disabled={locked}
                className={`mt-1 ${errors.tenthPercent ? "border-red-500" : ""}`}
              />
              {errors.tenthPercent && (
                <p className="mt-0.5 text-[11px] text-red-500">{errors.tenthPercent}</p>
              )}
            </div>

            <div>
              <Label htmlFor="twelfthPercent">
                12th Percentage <span className="text-red-500">*</span>
              </Label>
              <Input
                id="twelfthPercent"
                placeholder="e.g. 89.75"
                value={form.twelfthPercent}
                onChange={(e) => updateField("twelfthPercent", e.target.value)}
                disabled={locked}
                className={`mt-1 ${errors.twelfthPercent ? "border-red-500" : ""}`}
              />
              {errors.twelfthPercent && (
                <p className="mt-0.5 text-[11px] text-red-500">{errors.twelfthPercent}</p>
              )}
            </div>

            <div>
              <Label htmlFor="cgpa">
                CGPA (Till 3rd Sem) <span className="text-red-500">*</span>
              </Label>
              <Input
                id="cgpa"
                placeholder="e.g. 8.95"
                value={form.cgpa}
                onChange={(e) => updateField("cgpa", e.target.value)}
                disabled={locked}
                className={`mt-1 ${errors.cgpa ? "border-red-500" : ""}`}
              />
              {errors.cgpa && (
                <p className="mt-0.5 text-[11px] text-red-500">{errors.cgpa}</p>
              )}
            </div>

            <div>
              <Label htmlFor="sgpaSem3">3rd Sem SGPA (Optional)</Label>
              <Input
                id="sgpaSem3"
                placeholder="e.g. 9.10"
                value={form.sgpaSem3}
                onChange={(e) => updateField("sgpaSem3", e.target.value)}
                disabled={locked}
                className={`mt-1 ${errors.sgpaSem3 ? "border-red-500" : ""}`}
              />
              {errors.sgpaSem3 && (
                <p className="mt-0.5 text-[11px] text-red-500">{errors.sgpaSem3}</p>
              )}
            </div>
          </div>
        </div>

        {/* Section 3: Department, Specialization & FA Details */}
        <div>
          <div className="mb-3 border-b border-[#ece8df] pb-2 dark:border-[#2a3341]">
            <h2 className="text-sm font-bold text-[#1c2024] dark:text-white">
              3. Department, Specialization &amp; Faculty Advisor (FA) Details
            </h2>
            <p className="text-[11px] text-[#6b7280] dark:text-[#94a3b8]">
              Write Department and Specialization in full — do not use abbreviations like CSE, ECE, AIML, or DS.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="department">
                Department (In Full) <span className="text-red-500">*</span>
              </Label>
              <Input
                id="department"
                list="dept-suggestions"
                placeholder="e.g. Computer Science and Engineering"
                value={form.department}
                onChange={(e) => updateField("department", e.target.value)}
                disabled={locked}
                className={`mt-1 ${errors.department ? "border-red-500" : ""}`}
              />
              <datalist id="dept-suggestions">
                {DEPARTMENT_SUGGESTIONS.map((d) => (
                  <option key={d} value={d} />
                ))}
              </datalist>
              {errors.department && (
                <p className="mt-0.5 text-[11px] text-red-500">{errors.department}</p>
              )}
            </div>

            <div>
              <Label htmlFor="specialization">
                Specialization (In Full) <span className="text-red-500">*</span>
              </Label>
              <Input
                id="specialization"
                list="spec-suggestions"
                placeholder="e.g. Artificial Intelligence and Machine Learning"
                value={form.specialization}
                onChange={(e) => updateField("specialization", e.target.value)}
                disabled={locked}
                className={`mt-1 ${errors.specialization ? "border-red-500" : ""}`}
              />
              <datalist id="spec-suggestions">
                {SPECIALIZATION_SUGGESTIONS.map((s) => (
                  <option key={s} value={s} />
                ))}
              </datalist>
              {errors.specialization && (
                <p className="mt-0.5 text-[11px] text-red-500">{errors.specialization}</p>
              )}
            </div>

            <div>
              <Label htmlFor="section">Section</Label>
              <Input
                id="section"
                placeholder="e.g. AO1"
                value={form.section}
                onChange={(e) => updateField("section", e.target.value)}
                disabled={locked}
                className="mt-1"
              />
            </div>

            <div>
              <Label htmlFor="facultyAdvisor">
                Faculty Advisor (FA) Name <span className="text-red-500">*</span>
              </Label>
              <Input
                id="facultyAdvisor"
                placeholder="e.g. Dr. K. Ramesh"
                value={form.facultyAdvisor}
                onChange={(e) => updateField("facultyAdvisor", e.target.value)}
                disabled={locked}
                className={`mt-1 ${errors.facultyAdvisor ? "border-red-500" : ""}`}
              />
              {errors.facultyAdvisor && (
                <p className="mt-0.5 text-[11px] text-red-500">{errors.facultyAdvisor}</p>
              )}
            </div>

            <div>
              <Label htmlFor="facultyAdvisorEmail">Faculty Advisor Email (Optional)</Label>
              <Input
                id="facultyAdvisorEmail"
                type="email"
                placeholder="fa@srmist.edu.in"
                value={form.facultyAdvisorEmail}
                onChange={(e) => updateField("facultyAdvisorEmail", e.target.value)}
                disabled={locked}
                className={`mt-1 ${errors.facultyAdvisorEmail ? "border-red-500" : ""}`}
              />
              {errors.facultyAdvisorEmail && (
                <p className="mt-0.5 text-[11px] text-red-500">{errors.facultyAdvisorEmail}</p>
              )}
            </div>

            <div>
              <Label htmlFor="facultyAdvisorMobile">Faculty Advisor Mobile (Optional)</Label>
              <Input
                id="facultyAdvisorMobile"
                type="tel"
                placeholder="10-digit FA mobile number"
                value={form.facultyAdvisorMobile}
                onChange={(e) => updateField("facultyAdvisorMobile", e.target.value)}
                disabled={locked}
                className={`mt-1 ${errors.facultyAdvisorMobile ? "border-red-500" : ""}`}
              />
              {errors.facultyAdvisorMobile && (
                <p className="mt-0.5 text-[11px] text-red-500">{errors.facultyAdvisorMobile}</p>
              )}
            </div>
          </div>
        </div>

        {/* Optional Password if new student */}
        {!hasProfile && (
          <div className="rounded-lg border border-[#e2ded5] bg-[#faf8f4] p-4 dark:border-[#2a3341] dark:bg-[#161c24]">
            <p className="text-xs font-semibold text-[#1c2024] dark:text-white">
              Portal Password (Optional — for new students)
            </p>
            <p className="mt-0.5 text-[11px] text-[#6b7280] dark:text-[#94a3b8]">
              Set a password if you haven&apos;t registered yet so you can log in later to view or update your details.
            </p>
            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="password">Password (min 8 chars)</Label>
                <Input
                  id="password"
                  type="password"
                  value={form.password}
                  onChange={(e) => updateField("password", e.target.value)}
                  disabled={locked}
                  className={`mt-1 ${errors.password ? "border-red-500" : ""}`}
                />
                {errors.password && (
                  <p className="mt-0.5 text-[11px] text-red-500">{errors.password}</p>
                )}
              </div>
              <div>
                <Label htmlFor="confirmPassword">Confirm Password</Label>
                <Input
                  id="confirmPassword"
                  type="password"
                  value={form.confirmPassword}
                  onChange={(e) => updateField("confirmPassword", e.target.value)}
                  disabled={locked}
                  className={`mt-1 ${errors.confirmPassword ? "border-red-500" : ""}`}
                />
                {errors.confirmPassword && (
                  <p className="mt-0.5 text-[11px] text-red-500">{errors.confirmPassword}</p>
                )}
              </div>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-[#ece8df] pt-4 dark:border-[#2a3341]">
          <Link href="/">
            <Button type="button" variant="outline" size="sm">
              Cancel
            </Button>
          </Link>
          <Button
            type="submit"
            disabled={submitting || locked}
            className="gap-1.5 bg-[#165b33] text-white hover:bg-[#124929]"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Saving Basic Data…</span>
              </>
            ) : (
              <span>Save Basic Data &amp; FA Details</span>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
