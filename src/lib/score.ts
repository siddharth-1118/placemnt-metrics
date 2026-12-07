import { SCORE_CAPS, TOTAL_CAP, type LeetcodeScrapedData, type GithubScrapedData, type ScoreBreakdown } from "@/lib/types";

export const SCORE_CAP_KEYS = ["academic", "github", "coding", "projects", "internship", "extras"] as const;
export type ScoreCapKey = (typeof SCORE_CAP_KEYS)[number];

export const SCORE_LABELS: Record<ScoreCapKey, string> = {
  academic: "Academic Marks",
  github: "GitHub Profile",
  coding: "Coding Platforms",
  projects: "Projects",
  internship: "Internships",
  extras: "Extras & Certifications",
};

function clamp(v: number, max: number) {
  if (!Number.isFinite(v)) return 0;
  return Math.max(0, Math.min(max, Math.round(v * 100) / 100));
}

/** Clamp a coordinator-entered breakdown to the rubric caps. */
export function clampScores(input: Partial<Record<ScoreCapKey, number>>): ScoreBreakdown & { total: number } {
  const academic = clamp(input.academic ?? 0, SCORE_CAPS.academic);
  const github = clamp(input.github ?? 0, SCORE_CAPS.github);
  const coding = clamp(input.coding ?? 0, SCORE_CAPS.coding);
  const projects = clamp(input.projects ?? 0, SCORE_CAPS.projects);
  const internship = clamp(input.internship ?? 0, SCORE_CAPS.internship);
  const extras = clamp(input.extras ?? 0, SCORE_CAPS.extras);
  const total = clamp(
    academic + github + coding + projects + internship + extras,
    TOTAL_CAP
  );
  return { academic, github, coding, projects, internship, extras, total };
}

/**
 * 10th Percentage (Allotted: 2.5 Marks)
 * 96 to 100% - 2.5 Marks | 91 to 95% - 2 Marks | 86 to 90% - 1.5 Marks | 75 to 85% - 1 Mark | Below 75% - 0.5 Mark
 */
export function calculateTenthScore(tenth: number): number {
  if (tenth >= 96) return 2.5;
  if (tenth >= 91) return 2.0;
  if (tenth >= 86) return 1.5;
  if (tenth >= 75) return 1.0;
  return 0.5;
}

/**
 * 12th Percentage (Allotted: 2.5 Marks)
 * 96 to 100% - 2.5 Marks | 91 to 95% - 2 Marks | 86 to 90% - 1.5 Marks | 75 to 85% - 1 Mark | Below 75% - 0.5 Mark
 */
export function calculateTwelfthScore(twelfth: number): number {
  if (twelfth >= 96) return 2.5;
  if (twelfth >= 91) return 2.0;
  if (twelfth >= 86) return 1.5;
  if (twelfth >= 75) return 1.0;
  return 0.5;
}

/**
 * CGPA (Allotted: 5 Marks)
 * > 9.5 CGPA – 5 Marks | 9.1 to 9.5 CGPA - 4 Marks | 8.6 to 9.0 CGPA - 3 Marks | 7.5 to 8.5 CGPA - 2 Marks | Below 7.5% CGPA - 1 Mark
 */
export function calculateCgpaScore(cgpa: number): number {
  if (cgpa > 9.5) return 5.0;
  if (cgpa >= 9.1) return 4.0;
  if (cgpa >= 8.6) return 3.0;
  if (cgpa >= 7.5) return 2.0;
  return 1.0;
}

/** Total Academic Score (Max: 10.0 Marks) */
export function suggestAcademicScore(tenth: number, twelfth: number, cgpa: number): number {
  const t = calculateTenthScore(tenth);
  const w = calculateTwelfthScore(twelfth);
  const c = calculateCgpaScore(cgpa);
  return clamp(t + w + c, SCORE_CAPS.academic);
}

/**
 * GitHub Profile (Allotted: 15 Marks = 5 + 2 + 3 + 5)
 *  - Number of Contributions / Repositories in last 1 Year (5 Marks):
 *      > 20: 5 | 16 to 20: 4 | 11 to 15: 3 | 6 to 10: 2 | 1 to 5: 1 | 0: 0
 *  - Monthly Frequency (2 Marks):
 *      2 per Month: 2 | 1 per Month: 1 | 0: 0
 *  - Projects Done for Community (Max 2 Projects, 3 Marks):
 *      Each Project: 2 Marks (capped at 3)
 *  - Collaborations (Max 3, 5 Marks):
 *      Each collaboration: 2 Marks (capped at 5)
 */
export function suggestGithubScore(g?: GithubScrapedData | null): number {
  if (!g) return 0;
  let s = 0;

  // 1. Repositories / Contributions volume (Max 5)
  const reposCount = g.publicRepos;
  if (reposCount > 20 || g.contributionsLastYear >= 200) s += 5;
  else if (reposCount >= 16 || g.contributionsLastYear >= 150) s += 4;
  else if (reposCount >= 11 || g.contributionsLastYear >= 100) s += 3;
  else if (reposCount >= 6 || g.contributionsLastYear >= 50) s += 2;
  else if (reposCount >= 1 || g.contributionsLastYear >= 10) s += 1;

  // 2. Frequency of Contributions on Monthly Basis (Max 2)
  // Average >= 2 per month (~24/year) -> 2 marks; >= 1 per month (~12/year) -> 1 mark
  if (g.contributionsLastYear >= 24) s += 2;
  else if (g.contributionsLastYear >= 12) s += 1;

  // 3. Projects for community (Max 3)
  // Non-forked repos with descriptions or stars
  const originalProjects = g.topRepos.filter((r) => !r.isFork).length;
  if (originalProjects >= 2) s += 3;
  else if (originalProjects === 1) s += 2;

  // 4. Collaborations (Max 5)
  // Derived from forks, multi-language breadth, and starred repos
  const collabs = (g.totalForks > 0 ? 1 : 0) + (g.languages.length >= 3 ? 1 : 0) + (g.totalStars >= 5 ? 1 : 0);
  if (collabs >= 3) s += 5;
  else if (collabs === 2) s += 4;
  else if (collabs === 1) s += 2;

  return clamp(s, SCORE_CAPS.github);
}

/**
 * Coding Practice Platform (Allotted: 10 Marks = 5 + 5)
 *  - Badges / Recognitions Earned (5 Marks):
 *      >= 25: 5 | 20: 4 | 15: 3 | 10: 2 | 5: 1 | < 5: 0
 *  - Medium and Difficult Questions Solved (5 Marks):
 *      > 200: 5 | 150 to 200: 4 | 100 to 150: 3 | 50 to 100: 2 | 25 to 50: 1 | < 25: 0
 */
export function suggestCodingScore(l?: LeetcodeScrapedData | null): number {
  if (!l) return 0;
  let s = 0;

  // 1. Medium and Difficult Questions Solved (Max 5)
  const medAndHard = (l.solvedMedium ?? 0) + (l.solvedHard ?? 0);
  if (medAndHard > 200) s += 5;
  else if (medAndHard >= 150) s += 4;
  else if (medAndHard >= 100) s += 3;
  else if (medAndHard >= 50) s += 2;
  else if (medAndHard >= 25) s += 1;

  // 2. Badges / Contest recognitions (Max 5)
  // Derived from contest rating & milestone brackets
  const rating = l.contestRating ?? 0;
  if (rating >= 2100 || l.solvedTotal >= 400) s += 5;
  else if (rating >= 1900 || l.solvedTotal >= 300) s += 4;
  else if (rating >= 1700 || l.solvedTotal >= 200) s += 3;
  else if (rating >= 1500 || l.solvedTotal >= 100) s += 2;
  else if (rating > 0 || l.solvedTotal >= 30) s += 1;

  return clamp(s, SCORE_CAPS.coding);
}

/**
 * Auto-apply the scraped GitHub / LeetCode suggestions for a student, filling
 * only scores that are still zero (fresh submissions). Coordinator-entered
 * scores are never overwritten. Recomputes the total from all six components
 * and refreshes ranks. Called after the submit/rescrape scrapes settle.
 */
export async function applyAutoPlatformScores(studentId: string): Promise<void> {
  const { prisma } = await import("@/lib/prisma");
  const student = await prisma.student.findUnique({
    where: { id: studentId },
    include: { scrapes: true },
  });
  if (!student) return;

  const ghJob = student.scrapes.find((s) => s.platform === "GITHUB");
  const lcJob = student.scrapes.find((s) => s.platform === "LEETCODE");

  let ghData: GithubScrapedData | null = null;
  let lcData: LeetcodeScrapedData | null = null;
  try {
    if (ghJob?.status === "SUCCESS" && ghJob.dataJson) ghData = JSON.parse(ghJob.dataJson);
    if (lcJob?.status === "SUCCESS" && lcJob.dataJson) lcData = JSON.parse(lcJob.dataJson);
  } catch {
    // Corrupt payloads shouldn't block scoring — treat as missing.
  }

  const ghSuggested = suggestGithubScore(ghData);
  const lcSuggested = suggestCodingScore(lcData);

  // Fill zeros only — an explicit coordinator score always wins.
  const merged = {
    academic: student.scoreAcademic,
    github: student.scoreGithub > 0 ? student.scoreGithub : ghSuggested,
    coding: student.scoreCoding > 0 ? student.scoreCoding : lcSuggested,
    projects: student.scoreProjects,
    internship: student.scoreInternship,
    extras: student.scoreExtras,
  };
  const clamped = clampScores(merged);

  const unchanged =
    clamped.github === student.scoreGithub &&
    clamped.coding === student.scoreCoding &&
    clamped.total === student.totalScore;
  if (unchanged) return;

  await prisma.student.update({
    where: { id: student.id },
    data: {
      scoreGithub: clamped.github,
      scoreCoding: clamped.coding,
      totalScore: clamped.total,
    },
  });
  await assignRanks();
}

/**
 * Recompute dense placement ranks (1, 2, 3, …, ties share a rank) for all
 * students ordered by total score, then register number for stable ties.
 */
export async function assignRanks(): Promise<void> {
  // Imported lazily to keep this module edge-safe for client importers.
  const { prisma } = await import("@/lib/prisma");
  const students = await prisma.student.findMany({
    orderBy: [{ totalScore: "desc" }, { registerNumber: "asc" }],
    select: { id: true, totalScore: true },
  });

  let lastScore: number | null = null;
  let rank = 0;
  const updates: { id: string; rank: number | null }[] = [];
  for (const [i, s] of students.entries()) {
    if (s.totalScore <= 0) {
      updates.push({ id: s.id, rank: null });
      continue;
    }
    if (s.totalScore !== lastScore) {
      rank = i + 1;
      lastScore = s.totalScore;
    }
    updates.push({ id: s.id, rank });
  }

  await prisma.$transaction(
    updates.map((u) =>
      prisma.student.update({ where: { id: u.id }, data: { rank: u.rank } })
    )
  );
}
