import { clampScores, suggestAcademicScore } from "@/lib/score";
import type { ScoreAuditEntry, StudentDto } from "@/lib/types";

/**
 * Parse the Student.scoreAudit JSON column into typed entries (newest first
 * as stored). Corrupt / legacy payloads parse to [] instead of throwing.
 */
export function parseScoreAudit(raw: string | null | undefined): ScoreAuditEntry[] {
  try {
    const parsed = JSON.parse(raw || "[]");
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (e): e is ScoreAuditEntry =>
        typeof e === "object" &&
        e !== null &&
        typeof (e as { field?: unknown }).field === "string" &&
        typeof (e as { byName?: unknown }).byName === "string" &&
        typeof (e as { at?: unknown }).at === "string"
    );
  } catch {
    return [];
  }
}

interface DocRow {
  id: string;
  category: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  note: string | null;
  status: string;
  reviewedAt: Date | null;
  reviewNote: string | null;
  reviewedById?: string | null;
  reviewedByName?: string | null;
  createdAt: Date;
}

interface LinkRow {
  id: string;
  category: string;
  label: string;
  url: string;
  status: string;
  reviewedAt: Date | null;
  reviewNote: string | null;
  reviewedById?: string | null;
  reviewedByName?: string | null;
  createdAt: Date;
}

/**
 * WHO reviewed an item is evaluator-only information. Student-facing
 * responses must call redactReviewers(..., false) so the reviewer's name
 * never leaves the server for a student, whatever route built the DTO.
 */
export type ReviewerBearing = { reviewedByName: string | null };

export function redactReviewer<T extends ReviewerBearing>(
  dto: T,
  canSeeReviewer: boolean
): T {
  return canSeeReviewer ? dto : { ...dto, reviewedByName: null };
}

export function redactReviewers<T extends ReviewerBearing>(
  list: T[],
  canSeeReviewer: boolean
): T[] {
  return canSeeReviewer ? list : list.map((d) => ({ ...d, reviewedByName: null }));
}

export function docToDto(d: DocRow): StudentDto["documents"][number] {
  return {
    id: d.id,
    category: d.category,
    fileName: d.fileName,
    mimeType: d.mimeType,
    sizeBytes: d.sizeBytes,
    note: d.note,
    status: d.status === "VERIFIED" ? "VERIFIED" : d.status === "REJECTED" ? "REJECTED" : "PENDING",
    reviewedAt: d.reviewedAt?.toISOString() ?? null,
    reviewNote: d.reviewNote,
    reviewedByName: d.reviewedByName ?? null,
    createdAt: d.createdAt.toISOString(),
    // Session-authenticated (owner or evaluator); token param also accepted.
    fileUrl: `/api/documents/${d.id}/file`,
  };
}

export function linkToDto(l: LinkRow): StudentDto["projectLinks"][number] {
  return {
    id: l.id,
    category: l.category,
    label: l.label,
    url: l.url,
    status: l.status === "VERIFIED" ? "VERIFIED" : l.status === "REJECTED" ? "REJECTED" : "PENDING",
    reviewedAt: l.reviewedAt?.toISOString() ?? null,
    reviewNote: l.reviewNote,
    reviewedByName: l.reviewedByName ?? null,
    createdAt: l.createdAt.toISOString(),
  };
}

/** Map a Prisma student (+ scrapes) to the API DTO. */
export function toDto(
  s: {
  id: string;
  registerNumber: string;
  fullName: string;
  email: string;
  dob?: string | null;
  personalEmail?: string | null;
  mobileNumber?: string | null;
  alternateMobileNumber?: string | null;
  department?: string | null;
  specialization?: string | null;
  section?: string | null;
  facultyAdvisor: string | null;
  facultyAdvisorEmail?: string | null;
  facultyAdvisorMobile?: string | null;
  basicDataCompletedAt?: Date | null;
  tenthPercent: number;
  twelfthPercent: number;
  cgpa: number;
  sgpaSem1: number;
  sgpaSem2: number;
  sgpaSem3?: number;
  githubUrl: string | null;
  leetcodeUrl: string | null;
  proofUrls: string;
  status: string;
  coordinatorNote: string | null;
  verifiedById?: string | null;
  verifiedByName?: string | null;
  verifiedAt?: Date | null;
  scoreAudit?: string;
  academicOverridden: boolean;
  githubOverridden: boolean;
  codingOverridden: boolean;
  scoreAcademic: number;
  scoreGithub: number;
  scoreCoding: number;
  scoreInternship: number;
  scoreCertifications: number;
  scoreProjects: number;
  scoreFullstack: number;
  scoreHackathons: number;
  scoreInhouse: number;
  scoreMembership: number;
  scoreShl: number;
  totalScore: number;
  rank: number | null;
  createdAt: Date;
  updatedAt: Date;
  scrapes?: {
    platform: string;
    status: string;
    mode: string | null;
    dataJson: string | null;
    errorMessage: string | null;
    startedAt: Date;
    finishedAt: Date | null;
  }[];
  uploadToken?: string | null;
  documents?: DocRow[];
  projectLinks?: LinkRow[];
},
  documentsArg?: DocRow[],
  linksArg?: LinkRow[]): StudentDto {
  let proofUrls: StudentDto["proofUrls"] = [];
  try {
    const parsed = JSON.parse(s.proofUrls || "[]");
    if (Array.isArray(parsed)) {
      proofUrls = parsed.filter(
        (p): p is { label: string; url: string } =>
          typeof p === "object" && p !== null && typeof (p as { label?: unknown }).label === "string"
      );
    }
  } catch {
    proofUrls = [];
  }

  const rawCgpa = Number(s.cgpa || 0);
  const s1 = Number(s.sgpaSem1 || 0);
  const s2 = Number(s.sgpaSem2 || 0);
  const derivedCgpa = rawCgpa > 0
    ? rawCgpa
    : (s1 > 0 && s2 > 0)
      ? Math.round(((s1 + s2) / 2) * 100) / 100
      : (s1 > 0 ? s1 : (s2 > 0 ? s2 : 0));

  const rawAcad = Number(s.scoreAcademic || 0);
  const derivedAcad =
    rawAcad > 0 || s.academicOverridden
      ? rawAcad
      : (s.tenthPercent > 0 || s.twelfthPercent > 0 || derivedCgpa > 0)
        ? suggestAcademicScore(s.tenthPercent, s.twelfthPercent, derivedCgpa)
        : 0;

  return {
    id: s.id,
    registerNumber: s.registerNumber,
    fullName: s.fullName,
    email: s.email,
    dob: s.dob ?? null,
    personalEmail: s.personalEmail ?? null,
    mobileNumber: s.mobileNumber ?? null,
    alternateMobileNumber: s.alternateMobileNumber ?? null,
    department: s.department ?? null,
    specialization: s.specialization ?? null,
    section: s.section ?? null,
    facultyAdvisor: s.facultyAdvisor,
    facultyAdvisorEmail: s.facultyAdvisorEmail ?? null,
    facultyAdvisorMobile: s.facultyAdvisorMobile ?? null,
    basicDataCompletedAt: s.basicDataCompletedAt ? s.basicDataCompletedAt.toISOString() : null,
    tenthPercent: s.tenthPercent,
    twelfthPercent: s.twelfthPercent,
    cgpa: derivedCgpa,
    sgpaSem1: s.sgpaSem1,
    sgpaSem2: s.sgpaSem2,
    sgpaSem3: s.sgpaSem3 ?? 0,
    githubUrl: s.githubUrl,
    leetcodeUrl: s.leetcodeUrl,
    proofUrls,
    status: s.status === "VERIFIED" ? "VERIFIED" : "PENDING",
    coordinatorNote: s.coordinatorNote,
    verifiedByName: s.verifiedByName ?? null,
    verifiedAt: s.verifiedAt?.toISOString() ?? null,
    scoreAudit: parseScoreAudit(s.scoreAudit),
    autoOverrides: {
      academic: s.academicOverridden,
      github: s.githubOverridden,
      coding: s.codingOverridden,
    },
    documents: (documentsArg ?? s.documents ?? []).map(docToDto),
    projectLinks: (linksArg ?? s.projectLinks ?? []).map(linkToDto),
    scores: clampScores({
      academic: derivedAcad,
      github: s.scoreGithub,
      coding: s.scoreCoding,
      internship: s.scoreInternship,
      certifications: s.scoreCertifications,
      projects: s.scoreProjects,
      fullstack: s.scoreFullstack,
      hackathons: s.scoreHackathons,
      inhouse: s.scoreInhouse,
      membership: s.scoreMembership,
      shl: s.scoreShl,
    }),
    rank: s.rank,
    uploadToken: s.uploadToken ?? null,
    createdAt: s.createdAt.toISOString(),
    updatedAt: s.updatedAt.toISOString(),
    scrapes: (s.scrapes ?? []).map((sc) => {
      let data: StudentDto["scrapes"][number]["data"] = null;
      if (sc.dataJson) {
        try {
          data = JSON.parse(sc.dataJson);
        } catch {
          data = null;
        }
      }
      return {
        platform: sc.platform as StudentDto["scrapes"][number]["platform"],
        status: sc.status as StudentDto["scrapes"][number]["status"],
        mode: sc.mode === "live" ? "live" : sc.mode === "mock" ? "mock" : null,
        data,
        error: sc.errorMessage,
        startedAt: sc.startedAt.toISOString(),
        finishedAt: sc.finishedAt?.toISOString() ?? null,
      };
    }),
  };
}
