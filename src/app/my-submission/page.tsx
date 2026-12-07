import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { toDto } from "@/lib/dto";
import { StudentPortal } from "@/components/student/student-portal";

export const metadata: Metadata = {
  title: "Student Dashboard · Placement Metrics",
};

export default async function MySubmissionPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  const row = await prisma.student.findUnique({
    where: { id: user.id },
    include: { scrapes: true, documents: true, projectLinks: true },
  });
  if (!row) redirect("/student/submit");

  const student = toDto(row);
  const isCoordinator = user.role === "COORDINATOR" && user.evaluatorAssigned;

  return (
    <Suspense fallback={<div className="py-12 text-xs text-muted-foreground">Loading portal…</div>}>
      <StudentPortal student={student} isCoordinator={isCoordinator} />
    </Suspense>
  );
}
