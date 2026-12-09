import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, Plus, Tag } from "lucide-react";
import { EducationFormDialog } from "@/components/education/education-form-dialog";
import { getAccessibleEducationCampuses } from "@/lib/education/access";
import { formatCurrencyAmount } from "@/lib/currency";
import { getOrganizationCurrencyConfig } from "@/lib/currency/settings";
import { getProductAppPath } from "@/lib/product-app-routes";
import { getCurrentOrgContext } from "@/lib/organizations/current";
import { canTabPermission } from "@/lib/rbac/permissions";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database";
import { saveEducationFeeCategory } from "../../actions";

type SearchParams = Record<string, string | string[] | undefined>;
type FeeCategory = Database["public"]["Tables"]["education_fee_categories"]["Row"];
type AccountingAccount = Database["public"]["Tables"]["education_accounting_accounts"]["Row"];

function getSingleParam(params: SearchParams, key: string) {
  return typeof params[key] === "string" ? params[key] as string : "";
}

function FeeCategoryForm({
  branchId,
  category,
  accounts,
  currencyCode,
}: {
  branchId: string | null;
  category?: FeeCategory;
  accounts: AccountingAccount[];
  currencyCode: string;
}) {
  const availableAccounts = accounts.filter((account) => account.branch_id === null || (branchId !== null && account.branch_id === branchId));
  return <form action={saveEducationFeeCategory} className="grid gap-3 sm:grid-cols-2">
    {category && <input type="hidden" name="category_id" value={category.id} />}
    <input type="hidden" name="branch_id" value={branchId ?? ""} />
    {branchId === null && <p className="rounded-lg bg-blue-50 px-3 py-2 text-sm text-blue-800 sm:col-span-2">Shared across the organization</p>}
    <label className="text-sm font-medium text-slate-700">Category code
      <input required name="code" maxLength={32} pattern="[a-zA-Z0-9][a-zA-Z0-9_-]*" defaultValue={category?.code ?? ""} placeholder="tuition" className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal" />
    </label>
    <label className="text-sm font-medium text-slate-700">Category name
      <input required name="name" maxLength={120} defaultValue={category?.name ?? ""} placeholder="Tuition" className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal" />
    </label>
    <label className="text-sm font-medium text-slate-700">Classification
      <input required name="classification" maxLength={64} defaultValue={category?.classification ?? "other"} placeholder="academic" className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal" />
    </label>
    <label className="text-sm font-medium text-slate-700">Default amount ({currencyCode})
      <input name="default_amount" type="number" min="0.01" step="0.01" max="9999999999.99" defaultValue={category?.default_amount ?? ""} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal" />
    </label>
    <label className="text-sm font-medium text-slate-700">Default billing frequency
      <select name="billing_frequency" defaultValue={category?.billing_frequency ?? "per_academic_year"} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-normal">
        <option value="once_off">Once off</option>
        <option value="per_term">Per term</option>
        <option value="per_semester">Per semester</option>
        <option value="per_academic_year">Per academic year</option>
        <option value="monthly">Monthly</option>
        <option value="weekly">Weekly</option>
        <option value="custom">Custom dates</option>
      </select>
    </label>
    <label className="text-sm font-medium text-slate-700">Fee type
      <select name="fee_type" defaultValue={category?.fee_type ?? "compulsory"} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-normal">
        <option value="compulsory">Compulsory</option>
        <option value="optional">Optional</option>
        <option value="conditional">Conditional</option>
      </select>
    </label>
    <label className="text-sm font-medium text-slate-700">Income account
      <select name="income_account_id" defaultValue={category?.income_account_id ?? ""} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-normal">
        <option value="">Use campus default mapping</option>
        {availableAccounts.map((account) => <option key={account.id} value={account.id}>{account.code} · {account.name}</option>)}
      </select>
    </label>
    <label className="text-sm font-medium text-slate-700">Default due days
      <input name="default_due_days" type="number" min="0" max="3650" step="1" defaultValue={category?.default_due_days ?? ""} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal" />
    </label>
    <label className="text-sm font-medium text-slate-700">Tax treatment
      <select name="tax_treatment" defaultValue={category?.tax_treatment ?? "none"} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-normal">
        <option value="none">No tax</option>
        <option value="exclusive">Tax exclusive</option>
        <option value="inclusive">Tax inclusive</option>
        <option value="exempt">Tax exempt</option>
      </select>
    </label>
    <label className="text-sm font-medium text-slate-700">Tax rate (%)
      <input name="tax_rate" type="number" min="0" max="100" step="0.01" defaultValue={category?.tax_rate ?? ""} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal" />
    </label>
    <label className="text-sm font-medium text-slate-700">Proration method
      <select name="proration_method" defaultValue={category?.proration_method ?? "none"} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-normal">
        <option value="none">No proration</option>
        <option value="days">By days</option>
        <option value="weeks">By weeks</option>
        <option value="months">By months</option>
      </select>
    </label>
    <label className="flex items-center gap-2 self-end rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700">
      <input name="refundable" type="checkbox" defaultChecked={category?.refundable ?? false} className="h-4 w-4 rounded border-slate-300" />
      Refundable
    </label>
    <label className="flex items-center gap-2 self-end rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700">
      <input name="is_active" type="checkbox" defaultChecked={category?.is_active ?? true} className="h-4 w-4 rounded border-slate-300" />
      Active
    </label>
    <label className="text-sm font-medium text-slate-700 sm:col-span-2">Description
      <textarea name="description" rows={2} maxLength={500} defaultValue={category?.description ?? ""} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal" />
    </label>
    <div className="flex justify-end sm:col-span-2">
      <button type="submit" className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800">
        <Plus className="h-4 w-4" /> {category ? "Save category" : "Create category"}
      </button>
    </div>
  </form>;
}

export default async function EducationFeeCategoriesPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const context = await getCurrentOrgContext();
  if (!context) redirect("/login");
  if (!await canTabPermission("education_finance", "finance", "charges", "view")) {
    redirect("/dashboard?accessDenied=think-education.fee-categories");
  }

  const [params, { campuses }, currencyConfig, canCreate, canEdit] = await Promise.all([
    searchParams,
    getAccessibleEducationCampuses(context.orgId, context.userId),
    getOrganizationCurrencyConfig(),
    canTabPermission("education_finance", "finance", "charges", "create"),
    canTabPermission("education_finance", "finance", "charges", "edit"),
  ]);
  const requestedBranch = getSingleParam(params, "branch");
  const selectedBranch = campuses.some((campus) => campus.id === requestedBranch)
    ? requestedBranch
    : campuses[0]?.id ?? "";
  const supabase = await createClient();
  const [categoriesResult, accountsResult] = await Promise.all([
    supabase.from("education_fee_categories")
      .select("*")
      .eq("org_id", context.orgId)
      .order("name"),
    supabase.from("education_accounting_accounts")
      .select("*")
      .eq("org_id", context.orgId)
      .eq("account_type", "income")
      .eq("is_active", true)
      .order("code"),
  ]);
  if (categoriesResult.error) throw new Error(`Could not load fee categories: ${categoriesResult.error.message}`);
  if (accountsResult.error) throw new Error(`Could not load income accounts: ${accountsResult.error.message}`);

  const categories = categoriesResult.data ?? [];
  const accounts = accountsResult.data ?? [];
  const visibleCategories = selectedBranch
    ? categories.filter((category) => category.branch_id === null || category.branch_id === selectedBranch)
    : categories;
  const accountById = new Map(accounts.map((account) => [account.id, `${account.code} · ${account.name}`]));
  const branchName = campuses.find((campus) => campus.id === selectedBranch)?.name ?? "Campus";
  const errorCode = getSingleParam(params, "error");
  const errorMessage = errorCode === "invalid"
    ? "Check the category details, amount, tax rate, and selected income account."
    : errorCode === "duplicate"
      ? "A category with that code already exists at this campus."
      : errorCode === "save"
        ? "The fee category could not be saved. Please try again."
        : null;

  return <main className="mx-auto max-w-[1400px] space-y-5 p-4 md:p-6">
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <Link href={getProductAppPath("think-education", "/finance/structures")} className="inline-flex items-center gap-1 text-sm font-medium text-blue-700 hover:text-blue-900">
          <ArrowLeft className="h-4 w-4" /> Class Fee Structures
        </Link>
        <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-slate-500">Fees &amp; Finance <span className="px-1">›</span> Fee Categories</p>
        <div className="mt-2 flex items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-blue-700 text-white"><Tag className="h-5 w-5" /></span>
          <div>
            <h1 className="text-2xl font-bold text-slate-950">Fee Categories</h1>
            <p className="mt-0.5 text-sm text-slate-600">Configure reusable fee types, billing defaults, and income accounts.</p>
          </div>
        </div>
      </div>
      {canCreate && selectedBranch && <EducationFormDialog
        buttonLabel="New Category"
        title="Create fee category"
        description={`Set up a reusable category for ${branchName}.`}
      >
        <FeeCategoryForm branchId={selectedBranch} accounts={accounts} currencyCode={context.currency || currencyConfig.code} />
      </EducationFormDialog>}
    </header>

    {getSingleParam(params, "saved") === "1" && <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">Fee category saved.</p>}
    {errorMessage && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900">{errorMessage}</p>}

    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <form method="get" action={getProductAppPath("think-education", "/finance/categories")} className="flex flex-wrap items-end gap-3 border-b border-slate-200 p-4">
        <label className="min-w-[220px] text-xs font-semibold text-slate-600">Campus
          <select name="branch" defaultValue={selectedBranch} className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm font-normal text-slate-800">
            {campuses.map((campus) => <option key={campus.id} value={campus.id}>{campus.name}</option>)}
          </select>
        </label>
        <button type="submit" className="h-10 rounded-lg border border-slate-300 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50">View campus</button>
        <p className="text-sm text-slate-500">{visibleCategories.length} accessible categories</p>
      </form>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[960px] text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-600">
            <tr>
              {["Code & category", "Classification", "Default frequency", "Fee type", "Default amount", "Income account", "Status", "Actions"].map((heading) =>
                <th key={heading} className="px-4 py-3 font-semibold">{heading}</th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-slate-700">
            {visibleCategories.map((category) => <tr key={category.id} className="hover:bg-slate-50">
              <td className="px-4 py-3">
                <p className="font-semibold text-slate-900">{category.name}</p>
                <p className="mt-0.5 text-xs text-slate-500">{category.code}{category.description ? ` · ${category.description}` : ""}</p>
              </td>
              <td className="px-4 py-3 capitalize">{category.classification.replace(/_/g, " ")}</td>
              <td className="px-4 py-3">{category.billing_frequency.replace(/_/g, " ")}</td>
              <td className="px-4 py-3 capitalize">{category.fee_type}</td>
              <td className="px-4 py-3">{category.default_amount === null ? "—" : formatCurrencyAmount(Number(category.default_amount), currencyConfig)}</td>
              <td className="px-4 py-3">{category.income_account_id ? accountById.get(category.income_account_id) ?? "Mapped account" : "Campus default"}</td>
              <td className="px-4 py-3"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${category.is_active ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-600"}`}>{category.is_active ? "Active" : "Inactive"}</span></td>
              <td className="px-4 py-3">
                {canEdit && <EducationFormDialog
                  buttonLabel="Edit"
                  title={`Edit ${category.name}`}
                  description="Changes apply to new fee structures; existing published snapshots remain unchanged."
                >
                  <FeeCategoryForm branchId={category.branch_id} category={category} accounts={accounts} currencyCode={context.currency || currencyConfig.code} />
                </EducationFormDialog>}
              </td>
            </tr>)}
            {visibleCategories.length === 0 && <tr><td colSpan={8} className="px-4 py-12 text-center">
              <Tag className="mx-auto h-9 w-9 text-slate-300" />
              <p className="mt-3 font-semibold text-slate-800">No fee categories found</p>
              <p className="mt-1 text-sm text-slate-500">Create categories such as tuition, transport, meals, or examination fees.</p>
            </td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  </main>;
}
