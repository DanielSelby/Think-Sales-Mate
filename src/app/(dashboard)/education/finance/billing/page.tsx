import { randomUUID } from "node:crypto";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CheckCircle2, ClipboardList, CreditCard, Receipt } from "lucide-react";
import { formatCurrencyAmount } from "@/lib/currency";
import { getOrganizationCurrencyConfig } from "@/lib/currency/settings";
import { getAccessibleEducationCampuses } from "@/lib/education/access";
import { getCurrentOrgContext } from "@/lib/organizations/current";
import { getProductAppPath } from "@/lib/product-app-routes";
import { canTabPermission } from "@/lib/rbac/permissions";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database";
import {
  postEducationFeeBillingBatch,
  previewEducationFeeBillingBatch,
  reviewEducationFeeBillingBatch,
} from "../../actions";

type SearchParams = Record<string, string | string[] | undefined>;
type FeeBillingBatch = Database["public"]["Tables"]["education_fee_billing_batches"]["Row"];
type FeeBillingBatchItem = Database["public"]["Tables"]["education_fee_billing_batch_items"]["Row"];
type FeeStructureItem = Database["public"]["Tables"]["education_fee_structure_items"]["Row"];
type EnrollmentBillingRequest = Database["public"]["Tables"]["education_fee_enrollment_billing_requests"]["Row"];

function getSingleParam(params: SearchParams, key: string) {
  return typeof params[key] === "string" ? params[key] as string : "";
}

function statusClass(status: FeeBillingBatch["status"]) {
  if (status === "posted") return "bg-emerald-100 text-emerald-800";
  if (status === "approved") return "bg-blue-100 text-blue-800";
  if (status === "rejected" || status === "cancelled") return "bg-rose-100 text-rose-800";
  return "bg-amber-100 text-amber-800";
}

export default async function EducationFeeBillingPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const context = await getCurrentOrgContext();
  if (!context) redirect("/login");
  if (!await canTabPermission("education_finance", "finance", "charges", "view")) {
    redirect("/dashboard?accessDenied=think-education.fee-billing");
  }

  const [params, { campuses }, currencyConfig, canCreate, canApprove] = await Promise.all([
    searchParams,
    getAccessibleEducationCampuses(context.orgId, context.userId),
    getOrganizationCurrencyConfig(),
    canTabPermission("education_finance", "finance", "charges", "create"),
    canTabPermission("education_finance", "finance", "charges", "approve"),
  ]);
  if (campuses.length === 0) redirect(getProductAppPath("think-education", "/finance"));
  const branchIds = campuses.map((campus) => campus.id);
  const supabase = await createClient();
  const [structuresResult, batchesResult, enrollmentRequestsResult] = await Promise.all([
    supabase.from("education_fee_structures")
      .select("id, branch_id, class_id, academic_year_id, term_id, name, status")
      .eq("org_id", context.orgId)
      .in("branch_id", branchIds)
      .eq("status", "published")
      .order("name"),
    supabase.from("education_fee_billing_batches")
      .select("*")
      .eq("org_id", context.orgId)
      .in("branch_id", branchIds)
      .order("created_at", { ascending: false })
      .limit(30),
    supabase.from("education_fee_enrollment_billing_requests")
      .select("*")
      .eq("org_id", context.orgId)
      .in("branch_id", branchIds)
      .in("status", ["pending", "previewed"])
      .order("created_at", { ascending: false })
      .limit(50),
  ]);
  if (structuresResult.error) throw new Error(`Could not load published fee structures: ${structuresResult.error.message}`);
  if (batchesResult.error) throw new Error(`Could not load billing batches: ${batchesResult.error.message}`);
  if (enrollmentRequestsResult.error) throw new Error(`Could not load enrollment billing requests: ${enrollmentRequestsResult.error.message}`);

  const structures = structuresResult.data ?? [];
  const batches = (batchesResult.data ?? []) as FeeBillingBatch[];
  const enrollmentRequests = (enrollmentRequestsResult.data ?? []) as EnrollmentBillingRequest[];
  const requestedBatchId = getSingleParam(params, "batch");
  const selectedBatch = batches.find((batch) => batch.id === requestedBatchId) ?? null;
  const batchItemsResult = selectedBatch
    ? await supabase.from("education_fee_billing_batch_items")
      .select("*")
      .eq("org_id", context.orgId)
      .eq("batch_id", selectedBatch.id)
      .order("created_at")
    : { data: [] as FeeBillingBatchItem[], error: null };
  if (batchItemsResult.error) throw new Error(`Could not load billing preview details: ${batchItemsResult.error.message}`);
  const batchItems = (batchItemsResult.data ?? []) as FeeBillingBatchItem[];
  const studentIds = [...new Set(batchItems.map((item) => item.student_id))];
  const itemIds = [...new Set(batchItems.map((item) => item.structure_item_id))];
  const requestStudentIds = [...new Set(enrollmentRequests.map((request) => request.student_id))];
  const [studentsResult, feeItemsResult, requestStudentsResult] = await Promise.all([
    studentIds.length
      ? supabase.from("education_students").select("id, first_name, last_name").eq("org_id", context.orgId).in("id", studentIds)
      : Promise.resolve({ data: [], error: null }),
    itemIds.length
      ? supabase.from("education_fee_structure_items").select("*").eq("org_id", context.orgId).in("id", itemIds)
      : Promise.resolve({ data: [] as FeeStructureItem[], error: null }),
    requestStudentIds.length
      ? supabase.from("education_students").select("id, first_name, last_name").eq("org_id", context.orgId).in("id", requestStudentIds)
      : Promise.resolve({ data: [], error: null }),
  ]);
  if (studentsResult.error) throw new Error(`Could not load students in the billing preview: ${studentsResult.error.message}`);
  if (feeItemsResult.error) throw new Error(`Could not load fee items in the billing preview: ${feeItemsResult.error.message}`);
  if (requestStudentsResult.error) throw new Error(`Could not load enrollment request students: ${requestStudentsResult.error.message}`);
  const studentNames = new Map((studentsResult.data ?? []).map((student) => [
    student.id,
    `${student.first_name} ${student.last_name}`.trim(),
  ]));
  const feeItems = (feeItemsResult.data ?? []) as FeeStructureItem[];
  const feeItemDescriptions = new Map(feeItems.map((item) => [item.id, item.description]));
  const requestStudentNames = new Map((requestStudentsResult.data ?? []).map((student) => [
    student.id,
    `${student.first_name} ${student.last_name}`.trim(),
  ]));
  const requestedStructureId = getSingleParam(params, "structure_id");
  const enrollmentRequestId = getSingleParam(params, "enrollment_request_id");
  const enrollmentStudentId = getSingleParam(params, "student_id");
  const error = getSingleParam(params, "error");
  const notice = getSingleParam(params, "posted") === "1"
    ? "Billing batch posted successfully."
    : getSingleParam(params, "reviewed")
      ? `Billing batch ${getSingleParam(params, "reviewed")}.`
      : "";

  return <div className="space-y-6 p-4 sm:p-6">
    <header className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <p className="text-sm font-semibold uppercase tracking-wide text-blue-700">Education finance</p>
        <h1 className="mt-1 text-2xl font-bold text-slate-950">Billing batches</h1>
        <p className="mt-1 max-w-3xl text-sm text-slate-600">
          Preview enrolled students and applicable fee items first. Approval and posting are separate steps; posting creates charges and accounting entries.
        </p>
      </div>
      <Link href={getProductAppPath("think-education", "/finance/structures")} className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">
        <Receipt className="h-4 w-4" /> Fee structures
      </Link>
    </header>

    {error && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
      {error === "invalid" ? "Check the selected structure, billing frequency, and period date." : error === "not-found" ? "That structure or billing record could not be found." : error === "workflow" ? "This billing batch is no longer in the requested workflow state." : "The billing action could not be completed. Check your permissions and accounting mappings, then retry."}
    </p>}
    {notice && <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</p>}

    {enrollmentRequests.length > 0 && <section className="rounded-2xl border border-indigo-200 bg-indigo-50/60 p-5">
      <div className="mb-3">
        <h2 className="font-semibold text-indigo-950">Enrollment billing tasks</h2>
        <p className="text-sm text-indigo-800">Enrollment or structure publication queued these requests. They create no charge until a preview is approved and posted.</p>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {enrollmentRequests.map((request) => {
          const structure = structures.find((entry) => entry.id === request.structure_id);
          const previewHref = `${getProductAppPath("think-education", "/finance/billing")}?structure_id=${encodeURIComponent(request.structure_id)}&student_id=${encodeURIComponent(request.student_id)}&enrollment_request_id=${encodeURIComponent(request.id)}`;
          return <article key={request.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-indigo-100 bg-white p-3">
            <div>
              <p className="font-semibold text-slate-900">{requestStudentNames.get(request.student_id) ?? "Student"}</p>
              <p className="text-sm text-slate-600">{structure?.name ?? "Published fee structure"}</p>
              <p className="text-xs capitalize text-slate-500">{request.status.replaceAll("_", " ")}</p>
            </div>
            {request.preview_batch_id
              ? <Link href={`${getProductAppPath("think-education", "/finance/billing")}?batch=${encodeURIComponent(request.preview_batch_id)}`} className="rounded-lg border border-indigo-200 px-3 py-2 text-sm font-semibold text-indigo-800 hover:bg-indigo-50">View preview</Link>
              : <Link href={previewHref} className="rounded-lg bg-indigo-700 px-3 py-2 text-sm font-semibold text-white hover:bg-indigo-800">Create preview</Link>}
          </article>;
        })}
      </div>
    </section>}

    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center gap-3">
          <span className="rounded-xl bg-blue-50 p-2 text-blue-700"><ClipboardList className="h-5 w-5" /></span>
          <div>
            <h2 className="font-semibold text-slate-900">Create a billing preview</h2>
            <p className="text-sm text-slate-500">Only published structures are available.</p>
          </div>
        </div>
        {enrollmentStudentId && <p className="mb-4 rounded-lg border border-indigo-100 bg-indigo-50 px-3 py-2 text-sm text-indigo-900">
          This preview is limited to {requestStudentNames.get(enrollmentStudentId) ?? "the selected student"}.
        </p>}
        {structures.length === 0
          ? <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-600">Publish a fee structure before creating a billing preview.</p>
          : canCreate
            ? <form action={previewEducationFeeBillingBatch} className="space-y-4">
              <input type="hidden" name="request_key" value={randomUUID()} />
              <input type="hidden" name="student_id" value={enrollmentStudentId} />
              <input type="hidden" name="enrollment_request_id" value={enrollmentRequestId} />
              <label className="block text-sm font-medium text-slate-700">Published fee structure
                <select required name="structure_id" defaultValue={requestedStructureId} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-normal">
                  <option value="">Select a structure</option>
                  {structures.map((structure) => <option key={structure.id} value={structure.id}>{structure.name}</option>)}
                </select>
              </label>
              <label className="block text-sm font-medium text-slate-700">Billing frequency
                <select required name="billing_frequency" defaultValue="per_academic_year" className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-normal">
                  <option value="once_off">Once off</option>
                  <option value="per_term">Per term</option>
                  <option value="per_semester">Per semester</option>
                  <option value="per_academic_year">Per academic year</option>
                  <option value="monthly">Monthly</option>
                  <option value="weekly">Weekly</option>
                  <option value="custom">Custom date</option>
                </select>
              </label>
              <label className="block text-sm font-medium text-slate-700">Period date
                <input name="period_date" type="date" className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal" />
                <span className="mt-1 block text-xs font-normal text-slate-500">Required for monthly, weekly (choose Monday), and custom billing. Year and term dates come from the selected structure.</span>
              </label>
              <button type="submit" className="w-full rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800">
                Preview billing
              </button>
            </form>
            : <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-600">You can view batches but do not have permission to create previews.</p>}
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 className="font-semibold text-slate-900">Recent batches</h2>
            <p className="text-sm text-slate-500">Choose a preview to inspect its students and totals.</p>
          </div>
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">{batches.length}</span>
        </div>
        {batches.length === 0
          ? <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-600">No billing batches yet.</p>
          : <ul className="divide-y divide-slate-100">
            {batches.map((batch) => <li key={batch.id} className="py-3 first:pt-0 last:pb-0">
              <Link href={`${getProductAppPath("think-education", "/finance/billing")}?batch=${encodeURIComponent(batch.id)}`} className="flex flex-wrap items-center justify-between gap-3 rounded-lg px-2 py-2 hover:bg-slate-50">
                <span>
                  <span className="block text-sm font-semibold text-slate-900">{batch.billing_period_key}</span>
                  <span className="block text-xs text-slate-500">{batch.billing_frequency.replaceAll("_", " ")} · {new Date(batch.created_at).toLocaleDateString()}</span>
                </span>
                <span className="flex items-center gap-2">
                  <span className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${statusClass(batch.status)}`}>{batch.status}</span>
                  <span className="text-sm font-semibold text-slate-800">{formatCurrencyAmount(batch.net_total, currencyConfig)}</span>
                </span>
              </Link>
            </li>)}
          </ul>}
      </section>
    </div>

    {selectedBatch && <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-slate-500">Billing preview</p>
          <h2 className="mt-1 text-xl font-bold text-slate-950">{selectedBatch.billing_period_key}</h2>
          <p className="mt-1 text-sm text-slate-600">{selectedBatch.period_starts_on} to {selectedBatch.period_ends_on} · {selectedBatch.billing_frequency.replaceAll("_", " ")}</p>
        </div>
        <span className={`rounded-full px-3 py-1 text-sm font-semibold capitalize ${statusClass(selectedBatch.status)}`}>{selectedBatch.status}</span>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-500">Ready items</p><p className="mt-1 text-lg font-bold text-slate-900">{selectedBatch.ready_count}</p></div>
        <div className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-500">Excluded / already billed</p><p className="mt-1 text-lg font-bold text-slate-900">{selectedBatch.excluded_count}</p></div>
        <div className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-500">Before discounts</p><p className="mt-1 text-lg font-bold text-slate-900">{formatCurrencyAmount(selectedBatch.gross_total, currencyConfig)}</p></div>
        <div className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-500">Discounts</p><p className="mt-1 text-lg font-bold text-slate-900">{formatCurrencyAmount(selectedBatch.discount_total, currencyConfig)}</p></div>
        <div className="rounded-xl bg-blue-50 p-3"><p className="text-xs text-blue-700">Total to charge</p><p className="mt-1 text-lg font-bold text-blue-900">{formatCurrencyAmount(selectedBatch.net_total, currencyConfig)}</p></div>
      </div>

      {selectedBatch.status === "previewed" && canApprove && <form action={reviewEducationFeeBillingBatch} className="flex flex-wrap items-end gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
        <input type="hidden" name="batch_id" value={selectedBatch.id} />
        <label className="min-w-60 flex-1 text-sm font-medium text-slate-700">Review note
          <input name="note" maxLength={500} placeholder="Required when rejecting" className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-normal" />
        </label>
        <button name="decision" value="rejected" className="rounded-lg border border-rose-300 bg-white px-4 py-2.5 text-sm font-semibold text-rose-700 hover:bg-rose-50">Reject preview</button>
        <button name="decision" value="approved" className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800">
          <CheckCircle2 className="h-4 w-4" /> Approve batch
        </button>
      </form>}

      {selectedBatch.status === "approved" && canCreate && <form action={postEducationFeeBillingBatch} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-blue-200 bg-blue-50 p-4">
        <div>
          <p className="font-semibold text-blue-950">Ready to post</p>
          <p className="text-sm text-blue-800">Posting creates student charges and their accounting journals in one transaction.</p>
        </div>
        <input type="hidden" name="batch_id" value={selectedBatch.id} />
        <button className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800">
          <CreditCard className="h-4 w-4" /> Post charges
        </button>
      </form>}

      <div className="overflow-x-auto rounded-xl border border-slate-200">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
            <tr><th className="px-4 py-3">Student</th><th className="px-4 py-3">Fee item</th><th className="px-4 py-3">Proration</th><th className="px-4 py-3">Discount</th><th className="px-4 py-3">Amount</th><th className="px-4 py-3">Status</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {batchItems.map((item) => <tr key={item.id}>
              <td className="px-4 py-3 font-medium text-slate-900">{studentNames.get(item.student_id) ?? "Student"}</td>
              <td className="px-4 py-3 text-slate-700">{feeItemDescriptions.get(item.structure_item_id) ?? "Fee item"}</td>
              <td className="px-4 py-3 text-slate-600">{Math.round(item.proration_factor * 100)}%</td>
              <td className="px-4 py-3 text-slate-600">{formatCurrencyAmount(item.discount_amount, currencyConfig)}</td>
              <td className="px-4 py-3 font-semibold text-slate-900">{formatCurrencyAmount(item.net_amount, currencyConfig)}</td>
              <td className="px-4 py-3">
                <span className={`rounded-full px-2 py-1 text-xs font-semibold capitalize ${item.item_status === "ready" || item.item_status === "posted" ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-600"}`}>
                  {item.item_status.replaceAll("_", " ")}
                </span>
                {item.exclusion_reason && <span className="ml-2 text-xs text-slate-500">{item.exclusion_reason.replaceAll("_", " ")}</span>}
              </td>
            </tr>)}
            {batchItems.length === 0 && <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-500">No enrolled students matched this billing period.</td></tr>}
          </tbody>
        </table>
      </div>
    </section>}
  </div>;
}
