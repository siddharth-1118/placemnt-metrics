import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { ensureSchemaOnce } from "@/lib/migrate";
import { BasicDataView } from "@/components/dashboard/basic-data-view";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Student Basic Data & FA Details · Coordinator View",
  description:
    "Coordinator and Super Admin view of II Year (2025–2029) Student Basic Data & FA Details.",
};

export default async function CoordinatorBasicDataPage() {
  await ensureSchemaOnce();
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (!user.canViewSubmissions && !user.isSuperAdmin) {
    redirect("/");
  }

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <BasicDataView />
    </div>
  );
}
