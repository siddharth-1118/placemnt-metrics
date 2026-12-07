import { PrismaClient } from "@prisma/client";
import { hashPassword } from "../src/lib/password";

const prisma = new PrismaClient();

const COORDINATORS = [
  {
    reg: "COORD-FACULTY-01",
    name: "Dr. Ramesh (Placement Coordinator)",
    email: "coordinator@srmist.edu.in",
    password: "evaluator123",
    assigned: true,
  },
  {
    reg: "COORD-SV3824",
    name: "Coordinator (sv3824)",
    email: "sv3824@srmist.edu.in",
    password: "vSs@11182007",
    assigned: true,
  },
];

const DEMO_STUDENTS = [
  {
    reg: "RA2211003010182",
    name: "Arjun Kumar",
    email: "student@srmist.edu.in",
    password: "student123",
    fa: "Dr. Priya Sharma",
    tenth: 95.2,
    twelfth: 96.8,
    cgpa: 9.42,
    github: "https://github.com/torvalds",
    leetcode: "https://leetcode.com/u/neal_wu",
    status: "VERIFIED",
    scores: {
      academic: 8.5, // 10th(2.0) + 12th(2.5) + CGPA(4.0)
      github: 14.0,
      coding: 9.0,
      projects: 16.0, // Projects(5) + FSD(5) + Inhouse(6)
      internship: 10.0, // DRDO/ISRO(5) + SRM Placed(5)
      extras: 34.0, // Global Certs(15) + Hackathons(8) + SHL(9) + Memberships(2)
      total: 91.5,
      rank: 1,
    },
  },
  {
    reg: "RA2211003010045",
    name: "Sneha Patel",
    email: "sneha@srmist.edu.in",
    password: "student123",
    fa: "Dr. Priya Sharma",
    tenth: 92.4,
    twelfth: 93.0,
    cgpa: 9.15,
    github: "https://github.com/gaearon",
    leetcode: "https://leetcode.com/u/tourist",
    status: "PENDING",
    scores: {
      academic: 8.0, // 10th(2.0) + 12th(2.0) + CGPA(4.0)
      github: 12.0,
      coding: 8.0,
      projects: 13.0,
      internship: 8.0,
      extras: 30.0,
      total: 79.0,
      rank: 2,
    },
  },
];

async function main() {
  // 1. Seed Coordinators
  for (const c of COORDINATORS) {
    await prisma.student.upsert({
      where: { email: c.email },
      create: {
        registerNumber: c.reg,
        fullName: c.name,
        email: c.email,
        tenthPercent: 0,
        twelfthPercent: 0,
        cgpa: 0,
        role: "COORDINATOR",
        evaluatorAssigned: c.assigned,
        passwordHash: hashPassword(c.password),
      },
      update: {
        role: "COORDINATOR",
        evaluatorAssigned: c.assigned,
        passwordHash: hashPassword(c.password),
      },
    });
    console.log(`Coordinator ready: ${c.email}`);
  }

  // 2. Seed Demo Students
  for (const s of DEMO_STUDENTS) {
    const student = await prisma.student.upsert({
      where: { email: s.email },
      create: {
        registerNumber: s.reg,
        fullName: s.name,
        email: s.email,
        facultyAdvisor: s.fa,
        tenthPercent: s.tenth,
        twelfthPercent: s.twelfth,
        cgpa: s.cgpa,
        githubUrl: s.github,
        leetcodeUrl: s.leetcode,
        role: "STUDENT",
        evaluatorAssigned: false,
        passwordHash: hashPassword(s.password),
        status: s.status,
        scoreAcademic: s.scores.academic,
        scoreGithub: s.scores.github,
        scoreCoding: s.scores.coding,
        scoreProjects: s.scores.projects,
        scoreInternship: s.scores.internship,
        scoreExtras: s.scores.extras,
        totalScore: s.scores.total,
        rank: s.scores.rank,
      },
      update: {
        fullName: s.name,
        passwordHash: hashPassword(s.password),
        status: s.status,
        scoreAcademic: s.scores.academic,
        scoreGithub: s.scores.github,
        scoreCoding: s.scores.coding,
        scoreProjects: s.scores.projects,
        scoreInternship: s.scores.internship,
        scoreExtras: s.scores.extras,
        totalScore: s.scores.total,
        rank: s.scores.rank,
      },
    });

    // Add demo project links
    await prisma.projectLink.deleteMany({ where: { studentId: student.id } });
    await prisma.projectLink.create({
      data: {
        studentId: student.id,
        category: "PROJECT",
        label: "AI Portfolio & Resume Analyzer",
        url: "https://github.com/example/ai-analyzer",
        status: "VERIFIED",
      },
    });

    console.log(`Student ready: ${s.email} (Password: ${s.password})`);
  }

  console.log("Database seeded successfully with coordinator & student credentials!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
