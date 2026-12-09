import Link from "next/link";
import { redirect } from "next/navigation";
import { CheckCircle2, GraduationCap, Percent, Receipt } from "lucide-react";
import { formatCurrencyAmount } from "@/lib/currency";
import { getOrganizationCurrencyConfig } from "@/lib/currency/settings";
import { getAccessibleEducationCampuses } from "@/lib/education/access";
import { getCurrentOrgContext } from "@/lib/organizations/current";
import { getProductAppPath } from "@/lib/product-app-routes";
import { canTabPermission } from "@/lib/rbac/permissions";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database";
import { reviewEducationFeeConcession, saveEducationFeeConcession } from "../../actions";

type SearchParams = Record<string, string | string[] | undefined>;
type FeeConcession = Database["public"]["Tables"]["education_fee_concessions"]["Row"];

function getSingleParam(params: SearchParams, key: string) {
  return typeof params[key] === "string" ? params[key] as string : "";
}

function concessionStatusClass(status: FeeConcession["status"]) {
  if (status === "approved") return "bg-emerald-100 text-emerald-800";
  if (status === "rejected" || status === "cancelled") return "bg-rose-100 text-rose-800";
  return "bg-amber-100 text-amber-800";
}

export default async function EducationFeeConcessionsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const context = await getCurrentOrgContext();
  if (!context) redirect("/login");
  if (!await canTabPermission("education_finance", "finance", "charges", "view")) {
    redirect("/dashboard?accessDenied=think-education.fee-concessions");
  }
  const [params, { campuses }, currencyConfig, canCreate, canApprove] = await Promise.all([
    searchParams,
    getAccessibleEducationCampuses(context.orgId, context.userId),
    getOrganizationCurrencyConfig(),
    canTabPermission("education_finance", "finance", "charges", "create"),
    canTabPermission("education_finance", "finance", "charges", "approve"),
  ]);
  if (campuses.length === 0) redirect(getProductAppPath("think-education", "/finance"));

  const requestedBranch = getSingleParam(params, "branch");
  const branchIds = campuses.map((campus) => campus.id);
  const branchId = branchIds.includes(requestedBranch) ? requestedBranch : branchIds[0];
  const supabase = await createClient();
  const [studentsResult, categoriesResult, concessionsResult] = await Promise.all([
    supabase.from("education_students")
      .select("id, first_name, last_name")
      .eq("org_id", context.orgId)
      .eq("branch_id", branchId)
      .eq("status", "active")
      .order("last_name")
      .limit(5000),
    supabase.from("education_fee_categories")
      .select("id, branch_id, code, name, currency_code")
      .eq("org_id", context.orgId)
      .eq("is_active", true)
      .order("name"),
    supabase.from("education_fee_concessions")
      .select("*")
      .eq("org_id", context.orgId)
      .eq("branch_id", branchId)
      .order("created_at", { ascending: false })
      .limit(100),
  ]);
  if (studentsResult.error) throw new Error(`Could not load active students: ${studentsResult.error.message}`);
  if (categoriesResult.error) throw new Error(`Could not load fee categories: ${categoriesResult.error.message}`);
  if (concessionsResult.error) throw new Error(`Could not load scholarships and discounts: ${concessionsResult.error.message}`);

  const students = studentsResult.data ?? [];
  const categories = (categoriesResult.data ?? []).filter((category) =>
    category.currency_code === context.currency
      && (category.branch_id === null || category.branch_id === branchId)
  );
  const concessions = (concessionsResult.data ?? []) as FeeConcession[];
  const studentIds = [...new Set(concessions.map((concession) => concession.student_id))];
  const categoryIds = [...new Set(concessions.map((concession) => concession.fee_category_id).filter((id): id is string => Boolean(id)))];
  const [concessionStudentsResult, concessionCategoriesResult] = await Promise.all([
    studentIds.length
      ? supabase.from("education_students").select("id, first_name, last_name").eq("org_id", context.orgId).in("id", studentIds)
      : Promise.resolve({ data: [], error: null }),
    categoryIds.length
      ? supabase.from("education_fee_categories").select("id, name, code").eq("org_id", context.orgId).in("id", categoryIds)
      : Promise.resolve({ data: [], error: null }),
  ]);
  if (concessionStudentsResult.error) throw new Error(`Could not load concession students: ${concessionStudentsResult.error.message}`);
  if (concessionCategoriesResult.error) throw new Error(`Could not load concession categories: ${concessionCategoriesResult.error.message}`);
  const studentNames = new Map((concessionStudentsResult.data ?? []).map((student) => [
    student.id,
    `${student.first_name} ${student.last_name}`.trim(),
  ]));
  const categoryNames = new Map((concessionCategoriesResult.data ?? []).map((category) => [
    category.id,
    `${category.name} · ${category.code}`,
  ]));
  const error = getSingleParam(params, "error");
  const notice = getSingleParam(params, "requested") === "1"
    ? "Discount request submitted for approval."
    : getSingleParam(params, "reviewed")
      ? `Discount request ${getSingleParam(params, "reviewed")}.`
      : "";

  return <div className="space-y-6 p-4 sm:p-6">
    <header className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <p className="text-sm font-semibold uppercase tracking-wide text-blue-700">Education finance</p>
        <h1 className="mt-1 text-2xl font-bold text-slate-950">Scholarships & discounts</h1>
        <p className="mt-1 max-w-3xl text-sm text-slate-600">
          Requests require approval. If multiple approved concessions apply to one fee, billing applies only the largest discount, capped at that fee.
        </p>
      </div>
      <Link href={getProductAppPath("think-education", "/finance/billing")} className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">
        <Receipt className="h-4 w-4" /> Billing batches
      </Link>
    </header>

    <form method="get" className="flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-white p-4">
      <label className="min-w-60 text-sm font-medium text-slate-700">Campus
        <select name="branch" defaultValue={branchId} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-normal">
          {campuses.map((campus) => <option key={campus.id} value={campus.id}>{campus.name}</option>)}
        </select>
      </label>
      <button className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">Load campus</button>
    </form>

    {error && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
      {error === "invalid" ? "Check the student, category, discount value, and dates." : error === "not-found" ? "The student or discount request could not be found." : error === "workflow" ? "Only pending discount requests can be reviewed." : "The discount action could not be completed. Check your permissions and retry."}
    </p>}
    {notice && <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</p>}

    <div className="grid gap-6 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.3fr)]">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center gap-3">
          <span className="rounded-xl bg-violet-50 p-2 text-violet-700"><Percent className="h-5 w-5" /></span>
          <div>
            <h2 className="font-semibold text-slate-900">Request a concession</h2>
            <p className="text-sm text-slate-500">The request will not affect billing until approved.</p>
          </div>
        </div>
        {canCreate
          ? <form action={saveEducationFeeConcession} className="space-y-3">
            <input type="hidden" name="branch_id" value={branchId} />
            <label className="block text-sm font-medium text-slate-700">Student
              <select required name="student_id" className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-normal">
                <option value="">Select a student</option>
                {students.map((student) => <option key={student.id} value={student.id}>{student.last_name}, {student.first_name}</option>)}
              </select>
            </label>
            <label className="block text-sm font-medium text-slate-700">Fee category
              <select required name="fee_category_id" className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-normal">
                <option value="">Select a category</option>
                {categories.map((category) => <option key={category.id} value={category.id}>{category.name} · {category.code}</option>)}
              </select>
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="text-sm font-medium text-slate-700">Discount type
                <select name="discount_type" className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-normal">
                  <option value="percentage">Percentage</option>
                  <option value="fixed">Fixed amount</option>
                </select>
              </label>
              <label className="text-sm font-medium text-slate-700">Value
                <input required name="discount_value" type="number" min="0.01" max="9999999999.99" step="0.01" className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal" />
              </label>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <label className="text-sm font-medium text-slate-700">Effective from
                <input required name="effective_start" type="date" defaultValue={new Date().toISOString().slice(0, 10)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal" />
              </label>
              <label className="text-sm font-medium text-slate-700">Effective to
                <input name="effective_end" type="date" className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal" />
              </label>
            </div>
            <label className="block text-sm font-medium text-slate-700">Reason
              <textarea required name="reason" minLength={3} maxLength={500} rows={3} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal" />
            </label>
            <button disabled={students.length === 0 || categories.length === 0} className="w-full rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50">
              Submit for approval
            </button>
          </form>
          : <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-600">You can view concessions but do not have permission to request them.</p>}
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 className="font-semibold text-slate-900">Recent discount requests</h2>
            <p className="text-sm text-slate-500">Approved discounts apply to matching billing previews.</p>
          </div>
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">{concessions.length}</span>
        </div>
        {concessions.length === 0
          ? <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-600">No discount requests for this campus.</p>
          : <div className="space-y-3">
            {concessions.map((concession) => <article key={concession.id} className="rounded-xl border border-slate-200 p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="font-semibold text-slate-900">{studentNames.get(concession.student_id) ?? "Student"}</h3>
                  <p className="mt-0.5 text-sm text-slate-600">{categoryNames.get(concession.fee_category_id ?? "") ?? "Fee category"}</p>
                  <p className="mt-1 text-sm text-slate-700">
                    {concession.discount_type === "percentage" ? `${concession.discount_value}%` : formatCurrencyAmount(concession.discount_value, currencyConfig)}
                    {" · "}{concession.effective_start}{concession.effective_end ? ` to ${concession.effective_end}` : " onward"}
                  </p>
                  <p className="mt-2 text-sm text-slate-500">{concession.reason}</p>
                  {concession.review_note && <p className="mt-1 text-xs text-slate-500">Review note: {concession.review_note}</p>}
                </div>
                <span className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${concessionStatusClass(concession.status)}`}>{concession.status.replaceAll("_", " ")}</span>
              </div>
              {concession.status === "pending_approval" && canApprove && <form action={reviewEducationFeeConcession} className="mt-3 flex flex-wrap items-end gap-2 border-t border-slate-100 pt-3">
                <input type="hidden" name="concession_id" value={concession.id} />
                <input type="hidden" name="branch_id" value={branchId} />
                <label className="min-w-40 flex-1 text-xs font-medium text-slate-600">Review note
                  <input name="note" maxLength={500} placeholder="Required when rejecting" className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-normal" />
                </label>
                <button name="decision" value="rejected" className="rounded-lg border border-rose-300 px-3 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-50">Reject</button>
                <button name="decision" value="approved" className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-800"><CheckCircle2 className="h-4 w-4" /> Approve</button>
              </form>}
            </article>)}
          </div>}
      </section>
    </div>
    <p className="flex items-center gap-2 text-xs text-slate-500"><GraduationCap className="h-4 w-4" /> Only the largest applicable approved concession is applied to each fee item.</p>
  </div>;
}
