export type Platform = "GITHUB" | "LEETCODE";
export type ScrapeStatus = "PENDING" | "RUNNING" | "SUCCESS" | "FAILED";
export type ScrapeMode = "live" | "mock";
export type StudentStatus = "PENDING" | "VERIFIED";

/**
 * Official SRM Institute of Science and Technology
 * School of Computing 2022-2026 & 2023-2027 Batch Placement Metrics (Total: 100 Marks)
 */
export const SCORE_CAPS = {
  academic: 10, // 10th %: 2.5 · 12th %: 2.5 · CGPA: 5.0
  github: 15,   // 1y Contribs/Repos: 5 · Frequency: 2 · Community: 3 · Collaborations: 5
  coding: 10,   // LeetCode/Platforms Badges: 5 · Medium/Hard Solved: 5
  projects: 18, // Projects Done: 5 · FSD: 5 · Inhouse Projects (UROP/SERI): 8
  internship: 10, // DRDO/ISRO/IIT/NIT/Research: 5 · SRM Placement: 5 · F500: 4 · Small: 3
  extras: 37,   // Global Certs: 15 · Hackathons: 10 · SHL/NCET Assessment: 10 · Professional Memberships: 2
} as const;

export const TOTAL_CAP = 100;

export interface SrmMetricDefinition {
  id: string;
  name: string;
  allottedMarks: number;
  splitUp: string;
  category: "academic" | "github" | "coding" | "internship" | "projects" | "extras";
}

export const SRM_OFFICIAL_METRICS: SrmMetricDefinition[] = [
  {
    id: "tenth",
    name: "10th Percentage",
    allottedMarks: 2.5,
    splitUp: "96 to 100% – 2.5 Marks | 91 to 95% – 2 Marks | 86 to 90% – 1.5 Marks | 75 to 85% – 1 Mark | Below 75% – 0.5 Mark",
    category: "academic",
  },
  {
    id: "twelfth",
    name: "12th Percentage",
    allottedMarks: 2.5,
    splitUp: "96 to 100% – 2.5 Marks | 91 to 95% – 2 Marks | 86 to 90% – 1.5 Marks | 75 to 85% – 1 Mark | Below 75% – 0.5 Mark",
    category: "academic",
  },
  {
    id: "cgpa",
    name: "CGPA",
    allottedMarks: 5.0,
    splitUp: "> 9.5 CGPA – 5 Marks | 9.1 to 9.5 – 4 Marks | 8.6 to 9.0 – 3 Marks | 7.5 to 8.5 – 2 Marks | Below 7.5 – 1 Mark",
    category: "academic",
  },
  {
    id: "github",
    name: "GitHub Profile",
    allottedMarks: 15.0,
    splitUp: "Contribs/Repos in 1y (5 Mks) + Monthly Freq (2 Mks) + Community Projects (3 Mks) + Collaborations (5 Mks)",
    category: "github",
  },
  {
    id: "coding",
    name: "Coding Practice Platform",
    allottedMarks: 10.0,
    splitUp: "Badges/Recognitions (5 Marks: ≥25→5, 20→4, 15→3, 10→2, 5→1) + Medium/Hard Solved (5 Marks: >200→5, 150-200→4, 100-150→3, 50-100→2, 25-50→1)",
    category: "coding",
  },
  {
    id: "internship",
    name: "Internship Experience",
    allottedMarks: 10.0,
    splitUp: "DRDO/ISRO/IIT/NIT/Research/SRM Placement (5 Mks) | Fortune 500 (4 Mks) | Small Co (3 Mks) | <3 Mo (2 Mks) | Paid (1 Mk)",
    category: "internship",
  },
  {
    id: "certifications",
    name: "Skillset & Global Certifications",
    allottedMarks: 15.0,
    splitUp: "Global Certs (IBM, Cisco, RedHat, etc.): 5 Mks each | NPTEL: 2 Mks each | Coursera: 1 Mk each (Max 5 courses)",
    category: "extras",
  },
  {
    id: "projects",
    name: "Projects Done",
    allottedMarks: 5.0,
    splitUp: "Tier-1 (IIT/NIT/DRDO/ISRO/Samsung/Apollo): 5 Mks | Mobile/Web App: 3 Mks each | Mini Project: 1-2 Mks (Max 3 projects)",
    category: "projects",
  },
  {
    id: "fsd",
    name: "Full Stack Developer Experience",
    allottedMarks: 5.0,
    splitUp: "One verified FSD Project: 5 Marks | No FSD Projects: 0 Marks (Max 1 FSD Project)",
    category: "projects",
  },
  {
    id: "hackathons",
    name: "Coding Competition & Hackathons Won",
    allottedMarks: 10.0,
    splitUp: "First Prize: 5 Mks | Second Prize: 4 Mks | Third Prize: 3 Mks | Participated: 1 Mk (Max 4 Competitions)",
    category: "extras",
  },
  {
    id: "inhouse",
    name: "Inhouse Projects Done",
    allottedMarks: 8.0,
    splitUp: "Under SRMIST faculty or other University (UROP, SERI, Special Lab Projects): 4 Marks each (Max 2 projects)",
    category: "projects",
  },
  {
    id: "memberships",
    name: "Membership of Professional Bodies",
    allottedMarks: 2.0,
    splitUp: "At least one membership in IEEE, IET, ACM, CSI, ISTE with valid certificate: 2 Marks | No Membership: 0",
    category: "extras",
  },
  {
    id: "assessment",
    name: "SHL / NCET / Talent Discovery Assessment",
    allottedMarks: 10.0,
    splitUp: "90-100: 10 | 80-89: 9 | 70-79: 8 | 65-69: 7 | 60-64: 6 | 55-59: 5 | 50-54: 4 | 40-49: 3 | 30-39: 2 | 25-29: 1",
    category: "extras",
  },
];


export interface ProofLink {
  label: string;
  url: string;
}

/* --------------------------------- GitHub --------------------------------- */

export interface GithubRepo {
  name: string;
  description: string | null;
  url: string;
  stars: number;
  forks: number;
  language: string | null;
  isFork: boolean;
  updatedAt: string | null;
}

export interface GithubScrapedData {
  login: string;
  name: string | null;
  avatarUrl: string;
  profileUrl: string;
  bio: string | null;
  location: string | null;
  company: string | null;
  followers: number;
  following: number;
  publicRepos: number;
  /** Received across all public owned repos. */
  totalStars: number;
  totalForks: number;
  /** Total contributions in the last 365 days (approximated from the graph). */
  contributionsLastYear: number;
  /** 7×53 intensity grid, oldest first, matching GitHub's contribution graph. */
  contributionCalendar: { date: string; count: number }[];
  languages: { name: string; count: number; pct: number }[];
  topRepos: GithubRepo[];
}

/* -------------------------------- LeetCode -------------------------------- */

export interface LeetcodeSkillTag {
  name: string;
  /** Problems solved for this topic/language tag. */
  count: number;
}

export interface LeetcodeRecentSubmission {
  title: string;
  slug: string;
  solvedAt: string | null;
}

export interface LeetcodeScrapedData {
  username: string;
  name: string | null;
  avatarUrl: string | null;
  profileUrl: string;
  country: string | null;
  aboutMe: string | null;
  githubUrl: string | null;
  /** Global ranking (null if the profile has no rank yet). */
  ranking: number | null;
  /** Contest rating (null if no contests attended). */
  contestRating: number | null;
  attendedContests: number | null;
  topPercentage: number | null;
  solvedEasy: number;
  solvedMedium: number;
  solvedHard: number;
  solvedTotal: number;
  skillTags: LeetcodeSkillTag[];
  badges?: LeetcodeBadge[];
  recentSubmissions: LeetcodeRecentSubmission[];
}

export interface LeetcodeBadge {
  name: string;
  icon?: string | null;
}

/* ------------------------------ API contracts ------------------------------ */

export type DocStatus = "PENDING" | "VERIFIED" | "REJECTED";

export interface DocumentDto {
  id: string;
  category: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  note: string | null;
  status: DocStatus;
  reviewedAt: string | null;
  reviewNote: string | null;
  createdAt: string;
  /** URL the coordinator (or owner) can fetch the file from. */
  fileUrl: string;
}

export interface ProjectLinkDto {
  id: string;
  category: string;
  label: string;
  url: string;
  status: DocStatus;
  reviewedAt: string | null;
  reviewNote: string | null;
  createdAt: string;
}

export interface ScrapeJob {
  platform: Platform;
  status: ScrapeStatus;
  mode: ScrapeMode | null;
  data: GithubScrapedData | LeetcodeScrapedData | null;
  error: string | null;
  startedAt: string;
  finishedAt: string | null;
}

export interface ScoreBreakdown {
  academic: number;
  github: number;
  coding: number;
  projects: number;
  internship: number;
  extras: number;
}

export interface StudentDto {
  id: string;
  registerNumber: string;
  fullName: string;
  email: string;
  facultyAdvisor: string | null;
  tenthPercent: number;
  twelfthPercent: number;
  cgpa: number;
  githubUrl: string | null;
  leetcodeUrl: string | null;
  proofUrls: ProofLink[];
  status: StudentStatus;
  coordinatorNote: string | null;
  documents: DocumentDto[];
  projectLinks: ProjectLinkDto[];
  scores: ScoreBreakdown & { total: number };
  rank: number | null;
  createdAt: string;
  updatedAt: string;
  scrapes: ScrapeJob[];
}

export interface SubmitStudentInput {
  registerNumber: string;
  fullName: string;
  email: string;
  facultyAdvisor?: string;
  tenthPercent: number;
  twelfthPercent: number;
  cgpa: number;
  githubUrl?: string;
  leetcodeUrl?: string;
  proofUrls?: ProofLink[];
}
