import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireEvaluator } from "@/lib/auth";
import { buildXlsx, type XlsxRow } from "@/lib/xlsx";
import { ensureSchemaOnce } from "@/lib/migrate";

export const dynamic = "force-dynamic";

/**
 * GET /api/students/basic-data/export — evaluator-only consolidated Excel
 * sheet of Student Basic Data & FA Details, sorted by Registration Number.
 */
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
    },
  });

  const headers = [
    "S.No",
    "Registration Number",
    "Full Name (As per College Records)",
    "DOB (DD-MM-YYYY)",
    "SRMIST Email ID",
    "Personal Email ID",
    "Mobile Number",
    "Alternate / Parent Mobile Number",
    "10th Percentage",
    "12th Percentage",
    "CGPA (Till 3rd Semester)",
    "3rd Sem SGPA",
    "Department (Full)",
    "Specialization (Full)",
    "Section",
    "Faculty Advisor Name",
    "Faculty Advisor Email",
    "Faculty Advisor Mobile",
    "Basic Data Submitted",
  ];

  const columnWidths = [
    8, 22, 30, 16, 28, 28, 16, 22, 16, 16, 22, 14, 34, 34, 12, 26, 28, 18, 20,
  ];

  const rows: XlsxRow[] = [];

  students.forEach((s, idx) => {
    rows.push([
      { value: idx + 1, style: "center" },
      { value: s.registerNumber, style: "center" },
      s.fullName,
      { value: s.dob ?? "", style: "center" },
      s.email,
      s.personalEmail ?? "",
      { value: s.mobileNumber ?? "", style: "center" },
      { value: s.alternateMobileNumber ?? "", style: "center" },
      { value: Number(s.tenthPercent || 0).toFixed(2), style: "center" },
      { value: Number(s.twelfthPercent || 0).toFixed(2), style: "center" },
      { value: Number(s.cgpa || 0).toFixed(2), style: "center" },
      { value: s.sgpaSem3 ? Number(s.sgpaSem3).toFixed(2) : "", style: "center" },
      s.department ?? "",
      s.specialization ?? "",
      { value: s.section ?? "", style: "center" },
      s.facultyAdvisor ?? "",
      s.facultyAdvisorEmail ?? "",
      { value: s.facultyAdvisorMobile ?? "", style: "center" },
      {
        value: s.basicDataCompletedAt ? "Yes" : "Pending",
        style: "center",
      },
    ]);
  });

  const buffer = buildXlsx({
    sheetName: "Student Basic Data",
    headers,
    rows,
    columnWidths,
  });

  const today = new Date().toISOString().slice(0, 10);
  return new NextResponse(new Uint8Array(buffer), {
    status: 200,
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="SRM_Student_Basic_Data_2025_2029_${today}.xlsx"`,
      "Cache-Control": "no-store",
    },
  });
}
