import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, ClipboardList, Lock } from "lucide-react";
import { BasicDataForm } from "@/components/student/basic-data-form";
import { getSessionUser } from "@/lib/auth";
import { isSubmissionsLocked } from "@/lib/settings";
import { getStudentUnlock } from "@/lib/student-unlock";
import { ensureSchemaOnce } from "@/lib/migrate";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Student Basic Data & FA Details (2025–2029) · Placement Matrix Portal",
  description:
    "Collect II Year (2025–2029) Student Basic Data, 3rd Semester CGPA, and Faculty Advisor details.",
};

export default async function StudentBasicDataPage() {
  await ensureSchemaOnce();
  const user = await getSessionUser();
  if (!user) {
    redirect("/login");
  }

  const existing = await prisma.student.findUnique({
    where: { id: user.id },
    select: { id: true },
  });
  if (!existing) {
    redirect("/student/submit");
  }

  const isEvaluator = user.canViewSubmissions;
  const locked = !isEvaluator && (await isSubmissionsLocked());
  const unlock = await getStudentUnlock(user.id);
  const isUnlocked = !!unlock && unlock.sections.length > 0;
  const effectiveLocked = locked && !isUnlocked;

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6">
      <div className="mb-4">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5c6470] hover:text-[#1c2024] dark:text-[#94a3b8] dark:hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Home</span>
        </Link>
      </div>

      <div className="border-b border-[#e2ded5] pb-4 dark:border-[#262f3c]">
        <div className="inline-flex items-center gap-1.5 rounded border border-[#d6cfc0] bg-white px-2.5 py-0.5 text-xs font-semibold text-[#1c2024] dark:border-[#323d4c] dark:bg-[#1b222c] dark:text-[#f0ede6]">
          <ClipboardList className="h-3.5 w-3.5 text-[#165b33] dark:text-[#78d69f]" />
          <span>II Year (2025–2029) · Placement Cell Data Collection</span>
        </div>
        <h1 className="mt-2 text-xl font-bold tracking-tight text-[#1c2024] dark:text-white sm:text-2xl">
          Student Basic Data &amp; FA Details
        </h1>
        <p className="mt-0.5 text-xs text-[#5c6470] dark:text-[#94a3b8]">
          All students must fill up these details (including updated 3rd Semester CGPA) on or before 08-01-2027 (Friday).
        </p>
      </div>

      {effectiveLocked && (
        <div className="mt-6 flex items-start gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3.5 text-sm">
          <Lock className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
          <div>
            <p className="font-semibold text-amber-600">Submissions are closed</p>
            <p className="mt-0.5 text-[#5c6470] dark:text-[#94a3b8]">
              The coordinator has closed submissions. Contact your coordinator or Faculty Advisor if you need to update your basic data.
            </p>
          </div>
        </div>
      )}

      <div className="mt-5">
        <BasicDataForm locked={effectiveLocked} />
      </div>
    </div>
  );
}
