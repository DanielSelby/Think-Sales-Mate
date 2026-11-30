import Link from "next/link";
import { redirect } from "next/navigation";
import { Check, CircleDollarSign, X } from "lucide-react";
import { formatCurrencyAmount } from "@/lib/currency";
import { getOrganizationCurrencyConfig } from "@/lib/currency/settings";
import { getAccessibleEducationCampuses } from "@/lib/education/access";
import { getCurrentOrgContext } from "@/lib/organizations/current";
import { getProductAppPath } from "@/lib/product-app-routes";
import { canTabPermission } from "@/lib/rbac/permissions";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database";
import { saveEducationFeeServiceSelection } from "../../actions";

type SearchParams = Record<string, string | string[] | undefined>;
type FeeStructure = Database["public"]["Tables"]["education_fee_structures"]["Row"];
type FeeStructureItem = Database["public"]["Tables"]["education_fee_structure_items"]["Row"];
type FeeServiceSelection = Database["public"]["Tables"]["education_fee_service_selections"]["Row"];

function getSingleParam(params: SearchParams, key: string) {
  return typeof params[key] === "string" ? params[key] as string : "";
}

export default async function EducationOptionalServicesPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const context = await getCurrentOrgContext();
  if (!context) redirect("/login");
  if (!await canTabPermission("education_finance", "finance", "charges", "view")) {
    redirect("/dashboard?accessDenied=think-education.optional-services");
  }
  const [params, { campuses }, currencyConfig, canEdit] = await Promise.all([
    searchParams,
    getAccessibleEducationCampuses(context.orgId, context.userId),
    getOrganizationCurrencyConfig(),
    canTabPermission("education_finance", "finance", "charges", "edit"),
  ]);
  if (campuses.length === 0) redirect(getProductAppPath("think-education", "/finance"));

  const branchIds = campuses.map((campus) => campus.id);
  const supabase = await createClient();
  const structuresResult = await supabase.from("education_fee_structures")
    .select("id, branch_id, class_id, academic_year_id, name")
    .eq("org_id", context.orgId)
    .in("branch_id", branchIds)
    .eq("status", "published")
    .order("name");
  if (structuresResult.error) throw new Error(`Could not load published fee structures: ${structuresResult.error.message}`);
  const structures = (structuresResult.data ?? []) as Pick<FeeStructure, "id" | "branch_id" | "class_id" | "academic_year_id" | "name">[];
  const requestedStructureId = getSingleParam(params, "structure");
  const structure = structures.find((candidate) => candidate.id === requestedStructureId) ?? structures[0] ?? null;

  const [classesResult, itemsResult] = await Promise.all([
    structures.length
      ? supabase.from("education_classes").select("id, name").eq("org_id", context.orgId).in("id", structures.map((entry) => entry.class_id))
      : Promise.resolve({ data: [], error: null }),
    structure
      ? supabase.from("education_fee_structure_items")
        .select("*")
        .eq("org_id", context.orgId)
        .eq("structure_id", structure.id)
        .eq("is_active", true)
        .eq("fee_type", "optional")
        .order("item_number")
      : Promise.resolve({ data: [] as FeeStructureItem[], error: null }),
  ]);
  if (classesResult.error) throw new Error(`Could not load fee structure classes: ${classesResult.error.message}`);
  if (itemsResult.error) throw new Error(`Could not load optional fee items: ${itemsResult.error.message}`);
  const classNames = new Map((classesResult.data ?? []).map((classroom) => [classroom.id, classroom.name]));
  const items = (itemsResult.data ?? []) as FeeStructureItem[];

  const enrollmentResult = structure
    ? await supabase.from("education_student_enrollments")
      .select("student_id")
      .eq("org_id", context.orgId)
      .eq("branch_id", structure.branch_id)
      .eq("class_id", structure.class_id)
      .eq("academic_year_id", structure.academic_year_id)
      .eq("status", "active")
      .order("student_id")
    : { data: [], error: null };
  if (enrollmentResult.error) throw new Error(`Could not load enrolled students: ${enrollmentResult.error.message}`);
  const enrolledStudentIds = [...new Set((enrollmentResult.data ?? []).map((row) => row.student_id))];
  const requestedStudentId = getSingleParam(params, "student");
  const selectedStudentId = enrolledStudentIds.includes(requestedStudentId) ? requestedStudentId : enrolledStudentIds[0] ?? "";
  const [studentsResult, selectionsResult] = await Promise.all([
    enrolledStudentIds.length
      ? supabase.from("education_students").select("id, first_name, last_name").eq("org_id", context.orgId).in("id", enrolledStudentIds).order("last_name")
      : Promise.resolve({ data: [], error: null }),
    selectedStudentId && items.length
      ? supabase.from("education_fee_service_selections")
        .select("*")
        .eq("org_id", context.orgId)
        .eq("student_id", selectedStudentId)
        .in("structure_item_id", items.map((item) => item.id))
      : Promise.resolve({ data: [] as FeeServiceSelection[], error: null }),
  ]);
  if (studentsResult.error) throw new Error(`Could not load enrolled students: ${studentsResult.error.message}`);
  if (selectionsResult.error) throw new Error(`Could not load optional service selections: ${selectionsResult.error.message}`);
  const students = studentsResult.data ?? [];
  const selections = new Map((selectionsResult.data ?? []).map((selection) => [selection.structure_item_id, selection.is_selected]));
  const error = getSingleParam(params, "error");
  const saved = getSingleParam(params, "saved");

  return <div className="space-y-6 p-4 sm:p-6">
    <header className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <p className="text-sm font-semibold uppercase tracking-wide text-blue-700">Education finance</p>
        <h1 className="mt-1 text-2xl font-bold text-slate-950">Optional services</h1>
        <p className="mt-1 max-w-3xl text-sm text-slate-600">Select optional fee items for students who are actively enrolled in the published structure’s class. Selection only makes an item eligible for a billing preview.</p>
      </div>
      <Link href={getProductAppPath("think-education", "/finance/billing")} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">Billing batches</Link>
    </header>

    {error && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
      {error === "invalid" ? "Select a valid published optional fee item and enrolled student." : error === "not-found" ? "The fee item or student could not be found." : "The optional service selection could not be saved."}
    </p>}
    {saved && <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
      Optional service {saved === "true" ? "selected" : "removed"}.
    </p>}

    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <form method="get" className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-end">
        <label className="text-sm font-medium text-slate-700">Published structure
          <select name="structure" defaultValue={structure?.id ?? ""} required className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-normal">
            {structures.map((entry) => <option key={entry.id} value={entry.id}>{entry.name} · {classNames.get(entry.class_id) ?? "Class"}</option>)}
          </select>
        </label>
        <label className="text-sm font-medium text-slate-700">Enrolled student
          <select name="student" defaultValue={selectedStudentId} required className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-normal" disabled={students.length === 0}>
            {students.map((student) => <option key={student.id} value={student.id}>{student.last_name}, {student.first_name}</option>)}
          </select>
        </label>
        <button className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">Load services</button>
      </form>

      <div className="mt-5 border-t border-slate-100 pt-5">
        {!structure
          ? <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-600">Publish a fee structure first.</p>
          : students.length === 0
            ? <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-600">This class has no active enrolled students.</p>
            : items.length === 0
              ? <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-600">The selected structure has no active optional fee items.</p>
              : <div className="space-y-3">
                {items.map((item) => {
                  const isSelected = selections.get(item.id) ?? false;
                  return <article key={item.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-4">
                    <div className="flex items-start gap-3">
                      <span className="rounded-lg bg-indigo-50 p-2 text-indigo-700"><CircleDollarSign className="h-5 w-5" /></span>
                      <div>
                        <h2 className="font-semibold text-slate-900">{item.description}</h2>
                        <p className="mt-0.5 text-sm text-slate-600">{formatCurrencyAmount(item.amount, currencyConfig)} · {item.billing_frequency.replaceAll("_", " ")}</p>
                      </div>
                    </div>
                    {canEdit
                      ? <form action={saveEducationFeeServiceSelection}>
                        <input type="hidden" name="structure_id" value={structure.id} />
                        <input type="hidden" name="structure_item_id" value={item.id} />
                        <input type="hidden" name="student_id" value={selectedStudentId} />
                        <button name="is_selected" value={String(!isSelected)} className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold ${isSelected ? "border border-slate-300 text-slate-700 hover:bg-slate-50" : "bg-indigo-700 text-white hover:bg-indigo-800"}`}>
                          {isSelected ? <><X className="h-4 w-4" /> Remove selection</> : <><Check className="h-4 w-4" /> Select service</>}
                        </button>
                      </form>
                      : <span className={`rounded-full px-3 py-1 text-xs font-semibold ${isSelected ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-600"}`}>{isSelected ? "Selected" : "Not selected"}</span>}
                  </article>;
                })}
              </div>}
      </div>
    </section>
  </div>;
}
