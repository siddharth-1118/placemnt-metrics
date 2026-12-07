import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSessionUser, hashPassword, requireEvaluator } from "@/lib/auth";
import { isSubmissionsLocked } from "@/lib/settings";
import { isSectionUnlocked } from "@/lib/student-unlock";
import { clampScores, suggestAcademicScore } from "@/lib/score";
import { toDto } from "@/lib/dto";
import { ensureSchemaOnce } from "@/lib/migrate";

export const dynamic = "force-dynamic";

const ABBREVIATION_BLOCKLIST = new Set([
  "CSE",
  "CS",
  "IT",
  "ECE",
  "EEE",
  "EIE",
  "MECH",
  "CIVIL",
  "BIOTECH",
  "AERO",
  "AUTO",
  "CHEM",
  "AI",
  "ML",
  "AIML",
  "AI/ML",
  "AI&ML",
  "DS",
  "BDA",
  "CC",
  "IOT",
  "CSBS",
  "CTECH",
  "CINTEL",
  "NWC",
  "DSBS",
  "SWE",
  "GT",
  "FSD",
]);

function looksLikeAbbreviation(val: string): boolean {
  const cleaned = val.trim().toUpperCase();
  if (ABBREVIATION_BLOCKLIST.has(cleaned)) return true;
  // Also reject short all-caps tokens like "CSE (AIML)" or "AI & ML"
  const tokens = cleaned.split(/[\s()/,&-]+/).filter(Boolean);
  if (tokens.length > 0 && tokens.every((t) => ABBREVIATION_BLOCKLIST.has(t) || t.length <= 3)) {
    // Allow "Core" (4 chars) or "General"
    if (cleaned === "CORE" || cleaned === "GENERAL") return false;
    return true;
  }
  return false;
}

function isValidDob(dob: string): boolean {
  const m = /^(\d{2})-(\d{2})-(\d{4})$/.exec(dob);
  if (!m) return false;
  const day = Number(m[1]);
  const month = Number(m[2]);
  const year = Number(m[3]);
  if (year < 1990 || year > 2015 || month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }
  const d = new Date(year, month - 1, day);
  return d.getFullYear() === year && d.getMonth() === month - 1 && d.getDate() === day;
}

function hasMaxTwoDecimals(n: number): boolean {
  return Math.abs(n * 100 - Math.round(n * 100)) < 1e-6;
}

function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith("0")) return digits.slice(1);
  return digits;
}

const basicDataSchema = z.object({
  registerNumber: z
    .string()
    .trim()
    .min(6, "Register number is too short")
    .max(20, "Register number is too long")
    .regex(/^RA[A-Za-z0-9-]+$/, "Registration number must start with capital letters RA")
    .refine((v) => v.startsWith("RA"), "Registration number must start with capital letters RA")
    .transform((v) => v.toUpperCase()),
  fullName: z
    .string()
    .trim()
    .min(3, "Enter Full Name as per College Records")
    .max(100, "Name is too long"),
  dob: z
    .string()
    .trim()
    .regex(/^\d{2}-\d{2}-\d{4}$/, "DOB format must be DD-MM-YYYY")
    .refine(isValidDob, "Enter a valid date in DD-MM-YYYY format"),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Enter a valid SRMIST email")
    .refine((v) => v.endsWith("@srmist.edu.in"), "SRMIST mail ID must end with @srmist.edu.in"),
  personalEmail: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, "Personal Email ID is mandatory")
    .email("Enter a valid personal email address")
    .max(120),
  mobileNumber: z
    .string()
    .trim()
    .transform(normalizePhone)
    .refine((v) => /^\d{10}$/.test(v), "Enter a valid 10-digit mobile number"),
  alternateMobileNumber: z
    .string()
    .trim()
    .transform(normalizePhone)
    .refine(
      (v) => /^\d{10}$/.test(v),
      "Alternate mobile number is mandatory (10 digits — Father/Mother number if unavailable)"
    ),
  tenthPercent: z
    .union([z.number(), z.string()])
    .transform((v) => {
      const s = String(v).trim();
      if (s.includes("%")) return NaN;
      return Number(s);
    })
    .refine((n) => Number.isFinite(n), "Enter numeric percentage only without % symbol")
    .refine((n) => n >= 0 && n <= 100, "10th percentage must be between 0 and 100")
    .refine(hasMaxTwoDecimals, "10th percentage must be up to 2 decimal places"),
  twelfthPercent: z
    .union([z.number(), z.string()])
    .transform((v) => {
      const s = String(v).trim();
      if (s.includes("%")) return NaN;
      return Number(s);
    })
    .refine((n) => Number.isFinite(n), "Enter numeric percentage only without % symbol")
    .refine((n) => n >= 0 && n <= 100, "12th percentage must be between 0 and 100")
    .refine(hasMaxTwoDecimals, "12th percentage must be up to 2 decimal places"),
  cgpa: z
    .union([z.number(), z.string()])
    .transform((v) => Number(String(v).trim()))
    .refine((n) => Number.isFinite(n) && n > 0 && n <= 10, "CGPA till 3rd Semester is mandatory (0.01 – 10.00)")
    .refine(hasMaxTwoDecimals, "CGPA must be up to 2 decimal places"),
  sgpaSem3: z
    .union([z.number(), z.string(), z.undefined()])
    .optional()
    .transform((v) => (v === undefined || String(v).trim() === "" ? 0 : Number(String(v).trim())))
    .refine((n) => Number.isFinite(n) && n >= 0 && n <= 10, "3rd Sem SGPA must be between 0 and 10")
    .refine(hasMaxTwoDecimals, "3rd Sem SGPA must be up to 2 decimal places"),
  department: z
    .string()
    .trim()
    .min(8, "Mention full Department name (do not use abbreviations)")
    .max(120)
    .refine((v) => !looksLikeAbbreviation(v), "Do not use abbreviations — write Department in full"),
  specialization: z
    .string()
    .trim()
    .min(4, "Mention full Specialization name (do not use abbreviations)")
    .max(120)
    .refine((v) => !looksLikeAbbreviation(v), "Do not use abbreviations — write Specialization in full"),
  section: z.string().trim().max(20).optional().or(z.literal("")),
  facultyAdvisor: z
    .string()
    .trim()
    .min(3, "Faculty Advisor (FA) name is mandatory")
    .max(100),
  facultyAdvisorEmail: z
    .string()
    .trim()
    .toLowerCase()
    .optional()
    .or(z.literal(""))
    .refine((v) => !v || z.string().email().safeParse(v).success, "Enter a valid FA email"),
  facultyAdvisorMobile: z
    .string()
    .trim()
    .optional()
    .or(z.literal(""))
    .transform((v) => (v ? normalizePhone(v) : ""))
    .refine((v) => !v || /^\d{10}$/.test(v), "Enter a valid 10-digit FA mobile number"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(100)
    .optional()
    .or(z.literal("")),
});

/** GET /api/students/basic-data — evaluator-only list of Student Basic Data & FA Details */
export async function GET() {
  await ensureSchemaOnce();
  const { error } = await requireEvaluator();
  if (error) return error;

  const students = await prisma.student.findMany({
    where: {
      NOT: { registerNumber: { startsWith: "COORD-" } },
    },
    orderBy: [{ registerNumber: "asc" }],
    select: {
      id: true,
      registerNumber: true,
      fullName: true,
      dob: true,
      email: true,
      personalEmail: true,
      mobileNumber: true,
      alternateMobileNumber: true,
      tenthPercent: true,
      twelfthPercent: true,
      cgpa: true,
      sgpaSem3: true,
      department: true,
      specialization: true,
      section: true,
      facultyAdvisor: true,
      facultyAdvisorEmail: true,
      facultyAdvisorMobile: true,
      basicDataCompletedAt: true,
      updatedAt: true,
    },
  });

  return NextResponse.json({
    students: students.map((s) => ({
      ...s,
      basicDataCompletedAt: s.basicDataCompletedAt
        ? s.basicDataCompletedAt.toISOString()
        : null,
      updatedAt: s.updatedAt.toISOString(),
    })),
  });
}

/** POST /api/students/basic-data — save II Year (2025-2029) Student Basic Data & FA Details */
export async function POST(req: Request) {
  try {
    await ensureSchemaOnce();
    const session = await getSessionUser();
    const isEvaluator = session?.canViewSubmissions ?? false;
    const isStudentUnlocked = session
      ? (await isSectionUnlocked(session.id, "PROFILE")) ||
        (await isSectionUnlocked(session.id, "ACADEMIC")) ||
        (await isSectionUnlocked(session.id, "ALL"))
      : false;

    if (!isEvaluator && !isStudentUnlocked && (await isSubmissionsLocked())) {
      return NextResponse.json(
        { error: "Submissions are closed by the coordinator. Please contact your coordinator." },
        { status: 423 }
      );
    }

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }

    const parsed = basicDataSchema.safeParse(body);
    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path.join(".") || "form";
        if (!fieldErrors[key]) fieldErrors[key] = issue.message;
      }
      return NextResponse.json(
        { error: "Please fix the highlighted validation errors", fieldErrors },
        { status: 422 }
      );
    }

    const d = parsed.data;
    const tenthPercent = Math.round(d.tenthPercent * 100) / 100;
    const twelfthPercent = Math.round(d.twelfthPercent * 100) / 100;
    const cgpa = Math.round(d.cgpa * 100) / 100;
    const sgpaSem3 = Math.round((d.sgpaSem3 ?? 0) * 100) / 100;

    const existingByReg = await prisma.student.findUnique({
      where: { registerNumber: d.registerNumber },
    });
    const existingByEmail = await prisma.student.findUnique({
      where: { email: d.email },
    });

    if (
      existingByReg &&
      existingByEmail &&
      existingByReg.id !== existingByEmail.id
    ) {
      return NextResponse.json(
        {
          error: "Register number and SRMIST email belong to different records",
          fieldErrors: { email: "Email belongs to another register number" },
        },
        { status: 409 }
      );
    }

    const target = session && session.role === "STUDENT" && !isEvaluator
      ? await prisma.student.findUnique({ where: { id: session.id } })
      : existingByReg ?? existingByEmail;

    if (!session && target && target.passwordHash) {
      return NextResponse.json(
        {
          error:
            "This student account already exists. Please log in first so your existing profile can be pre-filled and updated securely.",
        },
        { status: 401 }
      );
    }

    if (
      session &&
      !isEvaluator &&
      ((existingByReg && existingByReg.id !== session.id) ||
        (existingByEmail && existingByEmail.id !== session.id))
    ) {
      return NextResponse.json(
        {
          error: "Register number or SRMIST email belongs to another student account",
        },
        { status: 409 }
      );
    }

    const basePayload = {
      fullName: d.fullName,
      dob: d.dob,
      personalEmail: d.personalEmail,
      mobileNumber: d.mobileNumber,
      alternateMobileNumber: d.alternateMobileNumber,
      tenthPercent,
      twelfthPercent,
      cgpa,
      sgpaSem3,
      department: d.department,
      specialization: d.specialization,
      section: d.section || null,
      facultyAdvisor: d.facultyAdvisor,
      facultyAdvisorEmail: d.facultyAdvisorEmail || null,
      facultyAdvisorMobile: d.facultyAdvisorMobile || null,
      basicDataCompletedAt: new Date(),
    };

    let saved;
    if (target) {
      const nextAcad = target.academicOverridden
        ? target.scoreAcademic
        : suggestAcademicScore(tenthPercent, twelfthPercent, cgpa);
      const breakdown = clampScores({
        academic: nextAcad,
        github: target.scoreGithub,
        coding: target.scoreCoding,
        internship: target.scoreInternship,
        certifications: target.scoreCertifications,
        projects: target.scoreProjects,
        fullstack: target.scoreFullstack,
        hackathons: target.scoreHackathons,
        inhouse: target.scoreInhouse,
        membership: target.scoreMembership,
        shl: target.scoreShl,
      });

      const isProfileUnlocked = await isSectionUnlocked(target.id, "PROFILE");
      saved = await prisma.student.update({
        where: { id: target.id },
        data: {
          ...basePayload,
          ...(isEvaluator || isProfileUnlocked
            ? { registerNumber: d.registerNumber, email: d.email }
            : {}),
          scoreAcademic: breakdown.academic,
          totalScore: breakdown.total,
        },
        include: { scrapes: true, documents: true, projectLinks: true },
      });
    } else {
      const nextAcad = suggestAcademicScore(tenthPercent, twelfthPercent, cgpa);
      const breakdown = clampScores({
        academic: nextAcad,
        github: 0,
        coding: 0,
        internship: 0,
        certifications: 0,
        projects: 0,
        fullstack: 0,
        hackathons: 0,
        inhouse: 0,
        membership: 0,
        shl: 0,
      });

      saved = await prisma.student.create({
        data: {
          registerNumber: d.registerNumber,
          email: d.email,
          ...basePayload,
          passwordHash: d.password ? hashPassword(d.password) : null,
          scoreAcademic: breakdown.academic,
          totalScore: breakdown.total,
        },
        include: { scrapes: true, documents: true, projectLinks: true },
      });
    }

    return NextResponse.json({
      student: toDto(saved),
      message: "Student Basic Data & FA details saved successfully.",
    });
  } catch (err) {
    console.error("[POST /api/students/basic-data]", err);
    return NextResponse.json(
      { error: "Failed to save basic data. Please try again." },
      { status: 500 }
    );
  }
}
