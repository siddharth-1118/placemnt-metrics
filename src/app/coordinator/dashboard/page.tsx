import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { Dashboard } from "@/components/dashboard/dashboard";

export const metadata: Metadata = {
  title: "Coordinator Dashboard · Placement Metrics",
  description: "Evaluation, student management, document verification, and placement analytics.",
};

export default async function CoordinatorDashboardPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (user.role !== "COORDINATOR" || !user.evaluatorAssigned) redirect("/my-submission");

  return (
    <div className="mx-auto w-full max-w-6xl">
      <Suspense fallback={<div className="py-12 text-xs text-muted-foreground">Loading dashboard…</div>}>
        <Dashboard
          user={{
            fullName: user.fullName,
            role: user.role,
            evaluatorAssigned: user.evaluatorAssigned,
          }}
        />
      </Suspense>
    </div>
  );
}
