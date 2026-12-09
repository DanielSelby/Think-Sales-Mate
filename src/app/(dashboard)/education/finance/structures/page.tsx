import Link from "next/link";
import { redirect } from "next/navigation";
import {
  Archive,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  CircleDollarSign,
  Tag,
} from "lucide-react";
import { EducationFormDialog } from "@/components/education/education-form-dialog";
import { getAccessibleEducationCampuses } from "@/lib/education/access";
import { formatCurrencyAmount } from "@/lib/currency";
import { getOrganizationCurrencyConfig } from "@/lib/currency/settings";
import { getProductAppPath } from "@/lib/product-app-routes";
import { getCurrentOrgContext } from "@/lib/organizations/current";
import { canTabPermission } from "@/lib/rbac/permissions";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database";
import {
  archiveEducationFeeStructure,
  publishEducationFeeStructure,
  reviewEducationFeeStructure,
  submitEducationFeeStructure,
} from "../../actions";
import { FeeStructureEditor } from "./fee-structure-editor";

const PAGE_SIZE = 40;
type SearchParams = Record<string, string | string[] | undefined>;
type FeeStructure = Database["public"]["Tables"]["education_fee_structures"]["Row"];
type FeeStructureItem = Database["public"]["Tables"]["education_fee_structure_items"]["Row"];
function getSingleParam(params: SearchParams, key: string) {
  return typeof params[key] === "string" ? params[key] as string : "";
}

function structuresHref(params: {
  branch?: string;
  year?: string;
  classId?: string;
  status?: string;
  search?: string;
  page?: number;
  structure?: string;
}) {
  const query = new URLSearchParams();
  if (params.branch) query.set("branch", params.branch);
  if (params.year) query.set("year", params.year);
  if (params.classId) query.set("class", params.classId);
  if (params.status && params.status !== "all") query.set("status", params.status);
  if (params.search) query.set("search", params.search);
  if (params.page && params.page > 1) query.set("page", String(params.page));
  if (params.structure) query.set("structure", params.structure);
  const suffix = query.toString();
  return `${getProductAppPath("think-education", "/finance/structures")}${suffix ? `?${suffix}` : ""}`;
}

function feeStructureStatusClass(status: FeeStructure["status"]) {
  if (status === "published") return "bg-emerald-100 text-emerald-800";
  if (status === "approved" || status === "pending_approval") return "bg-amber-100 text-amber-800";
  if (status === "archived") return "bg-slate-100 text-slate-600";
  if (status === "rejected") return "bg-rose-100 text-rose-800";
  return "bg-blue-100 text-blue-800";
}

export default async function EducationFeeStructuresPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const context = await getCurrentOrgContext();
  if (!context) redirect("/login");
  if (!await canTabPermission("education_finance", "finance", "charges", "view")) {
    redirect("/dashboard?accessDenied=think-education.fee-structures");
  }

  const [params, { campuses }, currencyConfig, canCreate, canEdit, canApprove] = await Promise.all([
    searchParams,
    getAccessibleEducationCampuses(context.orgId, context.userId),
    getOrganizationCurrencyConfig(),
    canTabPermission("education_finance", "finance", "charges", "create"),
    canTabPermission("education_finance", "finance", "charges", "edit"),
    canTabPermission("education_finance", "finance", "charges", "approve"),
  ]);
  if (campuses.length === 0) redirect(getProductAppPath("think-education", "/finance"));

  const requestedBranch = getSingleParam(params, "branch");
  const branchIds = campuses.map((campus) => campus.id);
  const selectedBranch = branchIds.includes(requestedBranch) ? requestedBranch : "";
  const scopedBranchIds = selectedBranch ? [selectedBranch] : branchIds;
  const requestedYear = getSingleParam(params, "year");
  const requestedClass = getSingleParam(params, "class");
  const requestedStatus = getSingleParam(params, "status");
  const validStatuses: FeeStructure["status"][] = ["draft", "pending_approval", "approved", "rejected", "published", "archived"];
  const selectedStatus: FeeStructure["status"] | "all" = validStatuses.includes(requestedStatus as FeeStructure["status"])
    ? requestedStatus as FeeStructure["status"]
    : "all";
  const search = getSingleParam(params, "search").trim().slice(0, 100);
  const page = Math.min(1_000_000, Math.max(1, Number.parseInt(getSingleParam(params, "page"), 10) || 1));
  const requestedStructure = getSingleParam(params, "structure");
  const supabase = await createClient();

  const [yearsResult, classesResult, termsResult, categoriesResult, accountsResult, structuresResult] = await Promise.all([
    supabase.from("education_academic_years")
      .select("id, name, starts_on, ends_on, status")
      .eq("org_id", context.orgId)
      .order("starts_on", { ascending: false }),
    supabase.from("education_classes")
      .select("id, branch_id, academic_year_id, name")
      .eq("org_id", context.orgId)
      .in("branch_id", scopedBranchIds)
      .eq("status", "active")
      .order("name"),
    supabase.from("education_academic_terms")
      .select("id, academic_year_id, name, status")
      .eq("org_id", context.orgId)
      .order("sequence_number"),
    supabase.from("education_fee_categories")
      .select("*")
      .eq("org_id", context.orgId)
      .eq("is_active", true)
      .order("name"),
    supabase.from("education_accounting_accounts")
      .select("*")
      .eq("org_id", context.orgId)
      .eq("account_type", "income")
      .eq("is_active", true)
      .order("code"),
    (() => {
      let query = supabase.from("education_fee_structures")
        .select("*", { count: "exact" })
        .eq("org_id", context.orgId)
        .in("branch_id", scopedBranchIds)
        .order("updated_at", { ascending: false })
        .order("id", { ascending: false });
      if (requestedYear) query = query.eq("academic_year_id", requestedYear);
      if (requestedClass) query = query.eq("class_id", requestedClass);
      if (selectedStatus !== "all") query = query.eq("status", selectedStatus);
      if (search) query = query.ilike("name", `%${search}%`);
      return query.range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
    })(),
  ]);
  if (yearsResult.error) throw new Error(`Could not load academic years: ${yearsResult.error.message}`);
  if (classesResult.error) throw new Error(`Could not load classes: ${classesResult.error.message}`);
  if (termsResult.error) throw new Error(`Could not load academic terms: ${termsResult.error.message}`);
  if (categoriesResult.error) throw new Error(`Could not load fee categories: ${categoriesResult.error.message}`);
  if (accountsResult.error) throw new Error(`Could not load income accounts: ${accountsResult.error.message}`);
  if (structuresResult.error) throw new Error(`Could not load fee structures: ${structuresResult.error.message}`);

  const years = yearsResult.data ?? [];
  const classes = classesResult.data ?? [];
  const terms = (termsResult.data ?? []).filter((term) => term.status === "planned" || term.status === "active");
  const categories = categoriesResult.data ?? [];
  const accounts = (accountsResult.data ?? []).map((account) => ({
    id: account.id,
    branch_id: account.branch_id,
    code: account.code,
    name: account.name,
  }));
  const structures = structuresResult.data ?? [];
  const structureIds = structures.map((structure) => structure.id);
  const itemsResult = structureIds.length
    ? await supabase.from("education_fee_structure_items")
      .select("*")
      .eq("org_id", context.orgId)
      .in("structure_id", structureIds)
      .order("item_number")
    : { data: [] as FeeStructureItem[], error: null };
  if (itemsResult.error) throw new Error(`Could not load fee structure items: ${itemsResult.error.message}`);
  const items = itemsResult.data ?? [];
  const itemsByStructure = new Map<string, FeeStructureItem[]>();
  for (const item of items) {
    const structureItems = itemsByStructure.get(item.structure_id) ?? [];
    structureItems.push(item);
    itemsByStructure.set(item.structure_id, structureItems);
  }
  const totalCount = structuresResult.count ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const selectedStructure = structures.find((structure) => structure.id === requestedStructure) ?? null;
  const selectedItems = selectedStructure ? itemsByStructure.get(selectedStructure.id) ?? [] : [];
  const classById = new Map(classes.map((classroom) => [classroom.id, classroom.name]));
  const campusById = new Map(campuses.map((campus) => [campus.id, campus.name]));
  const yearById = new Map(years.map((year) => [year.id, year.name]));
  const termById = new Map(terms.map((term) => [term.id, term.name]));
  const accountById = new Map(accounts.map((account) => [account.id, `${account.code} · ${account.name}`]));
  const availableYears = years.filter((year) => year.status === "planned" || year.status === "active");
  const selectedYear = years.some((year) => year.id === requestedYear) ? requestedYear : "";
  const createBranchId = selectedBranch || campuses[0]?.id || "";
  const createYearId = availableYears.some((year) => year.id === selectedYear)
    ? selectedYear
    : availableYears[0]?.id ?? "";
  const feeTotal = selectedItems.reduce((sum, item) => sum + Number(item.amount), 0);
  const publishedCount = structures.filter((structure) => structure.status === "published").length;
  const draftCount = structures.filter((structure) => structure.status === "draft" || structure.status === "rejected").length;
  const pageHref = (nextPage: number) => structuresHref({
    branch: selectedBranch,
    year: selectedYear,
    classId: requestedClass,
    status: selectedStatus,
    search,
    page: nextPage,
    structure: selectedStructure?.id,
  });
  if (page > totalPages) redirect(pageHref(totalPages));

  const errorCode = getSingleParam(params, "error");
  const errorMessage = errorCode === "invalid"
    ? "Review the class, dates, and fee item details. Custom schedules and eligibility rules must be valid JSON."
    : errorCode === "overlap"
      ? "Another published fee structure covers that class and effective period. Archive it or choose a non-overlapping date range."
      : errorCode === "workflow"
        ? "That action is not available for the structure's current status."
        : errorCode === "not-found"
          ? "The fee structure could not be found."
          : errorCode === "save"
            ? "The fee structure could not be saved. Please try again."
            : null;

  return <main className="mx-auto max-w-[1500px] space-y-5 p-4 md:p-6">
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <Link href={getProductAppPath("think-education", "/finance")} className="inline-flex items-center gap-1 text-sm font-medium text-blue-700 hover:text-blue-900">
          <ArrowLeft className="h-4 w-4" /> Fees &amp; Finance
        </Link>
        <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-slate-500">Fees &amp; Finance <span className="px-1">›</span> Class Fee Structures</p>
        <div className="mt-2 flex items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-blue-700 text-white"><BookOpen className="h-5 w-5" /></span>
          <div>
            <h1 className="text-2xl font-bold text-slate-950">Class Fee Structures</h1>
            <p className="mt-0.5 text-sm text-slate-600">Create versioned class fees, route them for approval, and publish immutable schedules.</p>
          </div>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <Link href={getProductAppPath("think-education", "/finance/categories")} className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">
          <Tag className="h-4 w-4" /> Fee Categories
        </Link>
        {canCreate && createBranchId && createYearId && categories.length > 0 && <EducationFormDialog
          buttonLabel="Create Structure"
          title="Create class fee structure"
          description="Add one or more fee items. A saved draft must be submitted, approved, and published before it becomes active."
        >
          <FeeStructureEditor
            campuses={campuses}
            years={years}
            classes={classes}
            terms={terms}
            categories={categories}
            accounts={accounts}
            initialStructure={null}
            initialItems={[]}
            defaultBranchId={createBranchId}
            defaultYearId={createYearId}
          />
        </EducationFormDialog>}
      </div>
    </header>

    {getSingleParam(params, "saved") === "1" && <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">Structure draft saved.</p>}
    {getSingleParam(params, "submitted") === "1" && <p role="status" className="rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900">Structure submitted for approval.</p>}
    {getSingleParam(params, "reviewed") === "approved" && <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">Structure approved. It can now be published.</p>}
    {getSingleParam(params, "reviewed") === "rejected" && <p role="status" className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">Structure rejected with reviewer feedback.</p>}
    {getSingleParam(params, "published") === "1" && <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">Structure published. This version is now immutable.</p>}
    {getSingleParam(params, "archived") === "1" && <p role="status" className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">Structure archived. Existing student charges are unchanged.</p>}
    {errorMessage && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900">{errorMessage}</p>}

    {categories.length === 0 && <p className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
      Create at least one active fee category before building a class fee structure.
    </p>}

    <section className="grid gap-3 sm:grid-cols-3">
      {[
        { label: "Structures in view", value: String(totalCount), icon: BookOpen, tone: "bg-blue-50 text-blue-700" },
        { label: "Published on this page", value: String(publishedCount), icon: CheckCircle2, tone: "bg-emerald-50 text-emerald-700" },
        { label: "Selected structure total", value: selectedStructure ? formatCurrencyAmount(feeTotal, currencyConfig) : "—", icon: CircleDollarSign, tone: "bg-amber-50 text-amber-700" },
      ].map(({ label, value, icon: Icon, tone }) => <article key={label} className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div><p className="text-sm text-slate-500">{label}</p><p className="mt-1 text-xl font-bold text-slate-950">{value}</p></div>
        <span className={`grid h-10 w-10 place-items-center rounded-xl ${tone}`}><Icon className="h-5 w-5" /></span>
      </article>)}
    </section>

    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <form method="get" action={getProductAppPath("think-education", "/finance/structures")} className="grid gap-3 border-b border-slate-200 p-4 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_1fr_1.4fr_auto]">
        <label className="text-xs font-semibold text-slate-600">Academic year
          <select name="year" defaultValue={selectedYear} className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm font-normal text-slate-800">
            <option value="">All years</option>
            {years.map((year) => <option key={year.id} value={year.id}>{year.name}</option>)}
          </select>
        </label>
        <label className="text-xs font-semibold text-slate-600">Campus
          <select name="branch" defaultValue={selectedBranch} className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm font-normal text-slate-800">
            <option value="">All assigned campuses</option>
            {campuses.map((campus) => <option key={campus.id} value={campus.id}>{campus.name}</option>)}
          </select>
        </label>
        <label className="text-xs font-semibold text-slate-600">Class
          <select name="class" defaultValue={requestedClass} className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm font-normal text-slate-800">
            <option value="">All classes</option>
            {classes.map((classroom) => <option key={classroom.id} value={classroom.id}>{classroom.name}</option>)}
          </select>
        </label>
        <label className="text-xs font-semibold text-slate-600">Status
          <select name="status" defaultValue={selectedStatus} className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm font-normal text-slate-800">
            <option value="all">All statuses</option>
            {validStatuses.map((status) => <option key={status} value={status}>{status.replace(/_/g, " ")}</option>)}
          </select>
        </label>
        <label className="text-xs font-semibold text-slate-600">Search structures
          <input name="search" defaultValue={search} maxLength={100} placeholder="Search structure name..." className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm font-normal text-slate-800" />
        </label>
        <button type="submit" className="h-10 self-end rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50">Apply filters</button>
      </form>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[1050px] text-left text-xs">
          <thead className="bg-slate-50 text-slate-700">
            <tr>
              {["Structure", "Class", "Campus", "Academic year / term", "Version", "Items", "Total", "Effective period", "Status", "Select"].map((heading) =>
                <th key={heading} className="px-3 py-3 font-semibold">{heading}</th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-slate-700">
            {structures.map((structure) => {
              const structureItems = itemsByStructure.get(structure.id) ?? [];
              const structureTotal = structureItems.filter((item) => item.is_active).reduce((sum, item) => sum + Number(item.amount), 0);
              const rowHref = structuresHref({
                branch: selectedBranch,
                year: selectedYear,
                classId: requestedClass,
                status: selectedStatus,
                search,
                page,
                structure: structure.id,
              });
              return <tr key={structure.id} className={selectedStructure?.id === structure.id ? "bg-blue-50/70" : "hover:bg-slate-50"}>
                <td className="px-3 py-3 font-semibold text-slate-900">{structure.name}</td>
                <td className="px-3 py-3">{classById.get(structure.class_id) ?? "Class"}</td>
                <td className="px-3 py-3">{campusById.get(structure.branch_id) ?? "Campus"}</td>
                <td className="px-3 py-3">{yearById.get(structure.academic_year_id) ?? "Academic year"}<span className="block text-slate-500">{structure.term_id ? termById.get(structure.term_id) ?? "Term" : "Full year"}</span></td>
                <td className="px-3 py-3">v{structure.version}</td>
                <td className="px-3 py-3">{structureItems.length}</td>
                <td className="px-3 py-3">{formatCurrencyAmount(structureTotal, currencyConfig)}</td>
                <td className="px-3 py-3">{structure.effective_start}{structure.effective_end ? ` – ${structure.effective_end}` : " onward"}</td>
                <td className="px-3 py-3"><span className={`rounded-full px-2 py-1 font-semibold capitalize ${feeStructureStatusClass(structure.status)}`}>{structure.status.replace(/_/g, " ")}</span></td>
                <td className="px-3 py-3">
                  <Link
                    href={`${rowHref}#selected-structure`}
                    aria-current={selectedStructure?.id === structure.id ? "location" : undefined}
                    className="font-semibold text-blue-700 hover:text-blue-900"
                  >
                    {selectedStructure?.id === structure.id ? "Selected" : "Select"}
                  </Link>
                </td>
              </tr>;
            })}
            {structures.length === 0 && <tr><td colSpan={10} className="px-4 py-12 text-center">
              <BookOpen className="mx-auto h-9 w-9 text-slate-300" />
              <p className="mt-3 font-semibold text-slate-800">No fee structures found</p>
              <p className="mt-1 text-sm text-slate-500">Adjust the filters or create a draft structure for an active class.</p>
            </td></tr>}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-4 py-3 text-sm">
        <p className="text-slate-500">Showing {structures.length ? (page - 1) * PAGE_SIZE + 1 : 0}–{Math.min(page * PAGE_SIZE, totalCount)} of {totalCount} structures</p>
        <div className="flex gap-2">
          {page > 1 && <Link href={pageHref(page - 1)} className="rounded-lg border border-slate-300 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50">Previous</Link>}
          {page < totalPages && <Link href={pageHref(page + 1)} className="rounded-lg border border-slate-300 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50">Next</Link>}
        </div>
      </div>
    </section>

    {selectedStructure && <section id="selected-structure" className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_280px]">
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-4">
          <div>
            <h2 className="font-semibold text-slate-950">{selectedStructure.name}</h2>
            <p className="mt-1 text-sm text-slate-500">
              {campusById.get(selectedStructure.branch_id) ?? "Campus"} · {classById.get(selectedStructure.class_id) ?? "Class"} · {yearById.get(selectedStructure.academic_year_id) ?? "Academic year"} · v{selectedStructure.version}
            </p>
          </div>
          <span className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${feeStructureStatusClass(selectedStructure.status)}`}>{selectedStructure.status.replace(/_/g, " ")}</span>
        </div>
        {selectedStructure.approval_note && <p className="border-b border-slate-100 bg-amber-50 px-4 py-3 text-sm text-amber-900">Reviewer note: {selectedStructure.approval_note}</p>}
        {selectedStructure.archive_reason && <p className="border-b border-slate-100 bg-slate-50 px-4 py-3 text-sm text-slate-700">Archive reason: {selectedStructure.archive_reason}</p>}
        <div className="grid gap-3 border-b border-slate-100 p-4 sm:grid-cols-3">
          <div className="rounded-lg bg-blue-50 p-3"><p className="text-xs text-blue-700">Fee items</p><p className="mt-1 text-xl font-bold text-blue-950">{selectedItems.length}</p></div>
          <div className="rounded-lg bg-emerald-50 p-3"><p className="text-xs text-emerald-700">Structure total</p><p className="mt-1 text-xl font-bold text-emerald-950">{formatCurrencyAmount(feeTotal, currencyConfig)}</p></div>
          <div className="rounded-lg bg-violet-50 p-3"><p className="text-xs text-violet-700">Effective period</p><p className="mt-1 text-sm font-bold text-violet-950">{selectedStructure.effective_start}{selectedStructure.effective_end ? ` – ${selectedStructure.effective_end}` : " onward"}</p></div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-left text-xs">
            <thead className="bg-slate-50 text-slate-700"><tr>
              {["Category", "Description", "Amount", "Frequency", "Type", "Due / deadline", "Income account", "Status"].map((heading) => <th key={heading} className="px-3 py-3 font-semibold">{heading}</th>)}
            </tr></thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {selectedItems.map((item) => <tr key={item.id}>
                <td className="px-3 py-3">{item.category_name_snapshot}<span className="block text-slate-500">{item.category_code_snapshot}</span></td>
                <td className="px-3 py-3 font-medium text-slate-900">{item.description}</td>
                <td className="px-3 py-3">{formatCurrencyAmount(Number(item.amount), currencyConfig)}</td>
                <td className="px-3 py-3 capitalize">{item.billing_frequency.replace(/_/g, " ")}</td>
                <td className="px-3 py-3 capitalize">{item.fee_type}</td>
                <td className="px-3 py-3">{item.due_on ?? "Not set"}{item.payment_deadline ? <span className="block text-slate-500">Pay by {item.payment_deadline}</span> : null}</td>
                <td className="px-3 py-3">{item.income_account_id ? accountById.get(item.income_account_id) ?? "Mapped account" : "Category default"}</td>
                <td className="px-3 py-3">{item.is_active ? "Active" : "Inactive"}</td>
              </tr>)}
            </tbody>
          </table>
        </div>
      </div>

      <aside className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <h3 className="font-semibold text-slate-900">Structure workflow</h3>
        {(selectedStructure.status === "draft" || selectedStructure.status === "rejected") && canEdit && <EducationFormDialog
          buttonLabel="Edit draft"
          title="Edit fee structure draft"
          description="Only draft or rejected structures can be edited. Submitted and published versions remain unchanged."
        >
          <FeeStructureEditor
            campuses={campuses}
            years={years}
            classes={classes}
            terms={terms}
            categories={categories}
            accounts={accounts}
            initialStructure={selectedStructure}
            initialItems={selectedItems}
            defaultBranchId={selectedStructure.branch_id}
            defaultYearId={selectedStructure.academic_year_id}
          />
        </EducationFormDialog>}
        {(selectedStructure.status === "draft" || selectedStructure.status === "rejected") && canEdit && <form action={submitEducationFeeStructure}>
          <input type="hidden" name="structure_id" value={selectedStructure.id} />
          <input type="hidden" name="branch_id" value={selectedStructure.branch_id} />
          <input type="hidden" name="academic_year_id" value={selectedStructure.academic_year_id} />
          <button type="submit" className="w-full rounded-lg bg-blue-700 px-3 py-2 text-sm font-semibold text-white hover:bg-blue-800">Submit for approval</button>
        </form>}
        {selectedStructure.status === "pending_approval" && canApprove && <div className="space-y-2 border-t border-slate-100 pt-3">
          <form action={reviewEducationFeeStructure} className="space-y-2">
            <input type="hidden" name="structure_id" value={selectedStructure.id} />
            <input type="hidden" name="branch_id" value={selectedStructure.branch_id} />
            <input type="hidden" name="academic_year_id" value={selectedStructure.academic_year_id} />
            <input type="hidden" name="decision" value="approved" />
            <button type="submit" className="w-full rounded-lg bg-emerald-700 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-800">Approve</button>
          </form>
          <form action={reviewEducationFeeStructure} className="space-y-2">
            <input type="hidden" name="structure_id" value={selectedStructure.id} />
            <input type="hidden" name="branch_id" value={selectedStructure.branch_id} />
            <input type="hidden" name="academic_year_id" value={selectedStructure.academic_year_id} />
            <input type="hidden" name="decision" value="rejected" />
            <label className="block text-xs font-medium text-slate-600">Reason for rejection
              <input required name="note" minLength={3} maxLength={500} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-normal" />
            </label>
            <button type="submit" className="w-full rounded-lg border border-rose-300 px-3 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-50">Reject with note</button>
          </form>
        </div>}
        {selectedStructure.status === "approved" && canApprove && <form action={publishEducationFeeStructure} className="border-t border-slate-100 pt-3">
          <input type="hidden" name="structure_id" value={selectedStructure.id} />
          <input type="hidden" name="branch_id" value={selectedStructure.branch_id} />
          <input type="hidden" name="academic_year_id" value={selectedStructure.academic_year_id} />
          <button type="submit" className="w-full rounded-lg bg-emerald-700 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-800">Publish version</button>
        </form>}
        {selectedStructure.status === "published" && canEdit && <details className="border-t border-slate-100 pt-3">
          <summary className="flex cursor-pointer list-none items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700"><Archive className="h-4 w-4" /> Archive version</summary>
          <form action={archiveEducationFeeStructure} className="mt-3 space-y-2">
            <input type="hidden" name="structure_id" value={selectedStructure.id} />
            <input type="hidden" name="branch_id" value={selectedStructure.branch_id} />
            <input type="hidden" name="academic_year_id" value={selectedStructure.academic_year_id} />
            <label className="block text-xs font-medium text-slate-600">Reason
              <input required name="reason" minLength={3} maxLength={500} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-normal" />
            </label>
            <button type="submit" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">Confirm archive</button>
          </form>
        </details>}
        {(selectedStructure.status === "published" || selectedStructure.status === "archived") && canCreate && <EducationFormDialog
          buttonLabel="Create new version"
          title="Create a new fee structure version"
          description="The prior version remains in history. Archive it before publishing an overlapping replacement."
        >
          <FeeStructureEditor
            campuses={campuses}
            years={years}
            classes={classes}
            terms={terms}
            categories={categories}
            accounts={accounts}
            initialStructure={null}
            initialItems={selectedItems}
            defaultBranchId={selectedStructure.branch_id}
            defaultYearId={selectedStructure.academic_year_id}
            defaultClassId={selectedStructure.class_id}
            defaultTermId={selectedStructure.term_id}
            defaultStructureName={`${selectedStructure.name} (Revision)`}
            defaultEffectiveStart={selectedStructure.effective_start}
            supersedesStructureId={selectedStructure.id}
          />
        </EducationFormDialog>}
        <Link href={getProductAppPath("think-education", "/finance")} className="block rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-center text-sm font-semibold text-blue-800 hover:bg-blue-100">
          Open existing charges &amp; payments
        </Link>
        {draftCount > 0 && <p className="text-xs text-slate-500">{draftCount} draft/rejected structure(s) on this page.</p>}
      </aside>
    </section>}
  </main>;
}
