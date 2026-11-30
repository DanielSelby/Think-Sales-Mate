"use client";

import { useRef, useState, type FormEvent } from "react";
import { Plus, Trash2 } from "lucide-react";
import type { Database } from "@/types/database";
import { saveEducationFeeStructure } from "../../actions";

type FeeCategory = Database["public"]["Tables"]["education_fee_categories"]["Row"];
type FeeStructure = Database["public"]["Tables"]["education_fee_structures"]["Row"];
type FeeStructureItem = Database["public"]["Tables"]["education_fee_structure_items"]["Row"];

type CampusOption = { id: string; name: string };
type YearOption = { id: string; name: string; starts_on: string; ends_on: string; status: string };
type ClassOption = { id: string; branch_id: string; academic_year_id: string; name: string };
type TermOption = { id: string; academic_year_id: string; name: string };
type AccountOption = { id: string; branch_id: string | null; code: string; name: string };
type EditorItem = {
  fee_category_id: string;
  description: string;
  amount: string;
  billing_frequency: FeeCategory["billing_frequency"];
  fee_type: FeeCategory["fee_type"];
  due_on: string;
  payment_deadline: string;
  proration_method: FeeCategory["proration_method"];
  refundable: boolean;
  income_account_id: string;
  eligibility_rule: string;
  custom_schedule: string;
  is_active: boolean;
};

function createEmptyItem(): EditorItem {
  return {
    fee_category_id: "",
    description: "",
    amount: "",
    billing_frequency: "per_academic_year",
    fee_type: "compulsory",
    due_on: "",
    payment_deadline: "",
    proration_method: "none",
    refundable: false,
    income_account_id: "",
    eligibility_rule: "{}",
    custom_schedule: "[]",
    is_active: true,
  };
}

function toEditorItem(item: FeeStructureItem): EditorItem {
  return {
    fee_category_id: item.fee_category_id,
    description: item.description,
    amount: String(item.amount),
    billing_frequency: item.billing_frequency,
    fee_type: item.fee_type,
    due_on: item.due_on ?? "",
    payment_deadline: item.payment_deadline ?? "",
    proration_method: item.proration_method,
    refundable: item.refundable,
    income_account_id: item.income_account_id ?? "",
    eligibility_rule: JSON.stringify(item.eligibility_rule, null, 2),
    custom_schedule: JSON.stringify(item.custom_schedule, null, 2),
    is_active: item.is_active,
  };
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isISODate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function isValidEligibilityRule(rule: Record<string, unknown>) {
  const allowedKeys = ["student_ids", "gender", "class_ids"];
  if (Object.keys(rule).some((key) => !allowedKeys.includes(key))) return false;
  for (const key of ["student_ids", "class_ids"] as const) {
    const value = rule[key];
    if (value !== undefined
      && (!Array.isArray(value) || value.length === 0 || !value.every((entry) =>
        typeof entry === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(entry)))) {
      return false;
    }
  }
  const gender = rule.gender;
  return gender === undefined
    || (typeof gender === "string" && gender.trim().length > 0)
    || (Array.isArray(gender) && gender.length > 0 && gender.every((entry) => typeof entry === "string" && entry.trim().length > 0));
}

export function FeeStructureEditor({
  campuses,
  years,
  classes,
  terms,
  categories,
  accounts,
  initialStructure,
  initialItems,
  defaultBranchId,
  defaultYearId,
  supersedesStructureId,
  defaultClassId,
  defaultTermId,
  defaultStructureName,
  defaultEffectiveStart,
}: {
  campuses: CampusOption[];
  years: YearOption[];
  classes: ClassOption[];
  terms: TermOption[];
  categories: FeeCategory[];
  accounts: AccountOption[];
  initialStructure: FeeStructure | null;
  initialItems: FeeStructureItem[];
  defaultBranchId: string;
  defaultYearId: string;
  supersedesStructureId?: string | null;
  defaultClassId?: string;
  defaultTermId?: string | null;
  defaultStructureName?: string;
  defaultEffectiveStart?: string;
}) {
  const [branchId, setBranchId] = useState(initialStructure?.branch_id ?? defaultBranchId);
  const [yearId, setYearId] = useState(initialStructure?.academic_year_id ?? defaultYearId);
  const [classId, setClassId] = useState(initialStructure?.class_id ?? defaultClassId ?? "");
  const [termId, setTermId] = useState(initialStructure?.term_id ?? defaultTermId ?? "");
  const [items, setItems] = useState<EditorItem[]>(
    initialItems.length ? initialItems.map(toEditorItem) : [createEmptyItem()],
  );
  const [jsonError, setJsonError] = useState("");
  const itemsInput = useRef<HTMLInputElement>(null);
  const submitting = useRef(false);
  const isEditing = initialStructure !== null;
  const visibleClasses = classes.filter((classroom) => classroom.branch_id === branchId && classroom.academic_year_id === yearId);
  const visibleTerms = terms.filter((term) => term.academic_year_id === yearId);
  const visibleCategories = categories.filter((category) => category.branch_id === null || category.branch_id === branchId);
  const visibleAccounts = accounts.filter((account) => account.branch_id === null || account.branch_id === branchId);

  const updateItem = (index: number, patch: Partial<EditorItem>) => {
    setItems((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, ...patch } : item));
  };
  const lockedScope = isEditing || Boolean(supersedesStructureId);

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    if (submitting.current) {
      submitting.current = false;
      return;
    }
    event.preventDefault();
    try {
      const payload = items.map((item) => {
        const eligibilityRule: unknown = JSON.parse(item.eligibility_rule || "{}");
        const customSchedule: unknown = JSON.parse(item.custom_schedule || "[]");
        if (!isObject(eligibilityRule) || !Array.isArray(customSchedule)) {
          throw new Error("Eligibility rules must be a JSON object and custom billing dates must be a JSON array.");
        }
        if (item.fee_type === "conditional"
          && (Object.keys(eligibilityRule).length === 0 || !isValidEligibilityRule(eligibilityRule))) {
          throw new Error("Use a supported eligibility rule: student_ids, gender, or class_ids.");
        }
        if (item.billing_frequency === "custom"
          && (customSchedule.length === 0 || !customSchedule.every(isISODate))) {
          throw new Error("Custom billing dates must be a non-empty array of valid YYYY-MM-DD dates.");
        }
        if ((item.billing_frequency === "per_term" || item.billing_frequency === "per_semester") && !termId) {
          throw new Error("Select a term or semester when using a term-based billing frequency.");
        }
        return {
          fee_category_id: item.fee_category_id,
          description: item.description.trim(),
          amount: Number(item.amount),
          billing_frequency: item.billing_frequency,
          fee_type: item.fee_type,
          due_on: item.due_on || null,
          payment_deadline: item.payment_deadline || null,
          proration_method: item.proration_method,
          refundable: item.refundable,
          income_account_id: item.income_account_id || null,
          eligibility_rule: eligibilityRule,
          custom_schedule: customSchedule,
          is_active: item.is_active,
        };
      });
      if (itemsInput.current) itemsInput.current.value = JSON.stringify(payload);
      setJsonError("");
      submitting.current = true;
      event.currentTarget.requestSubmit();
    } catch (error) {
      setJsonError(error instanceof Error ? error.message : "Check the JSON values for each fee item.");
    }
  };

  return <form action={saveEducationFeeStructure} onSubmit={onSubmit} className="space-y-5">
    {initialStructure && <input type="hidden" name="structure_id" value={initialStructure.id} />}
    <input type="hidden" name="supersedes_structure_id" value={supersedesStructureId ?? initialStructure?.supersedes_structure_id ?? ""} />
    <input type="hidden" name="items_json" ref={itemsInput} value="[]" readOnly />
    <div className="grid gap-3 sm:grid-cols-2">
      {lockedScope ? <>
        <input type="hidden" name="branch_id" value={branchId} />
        <input type="hidden" name="academic_year_id" value={yearId} />
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700">
          Campus: {campuses.find((campus) => campus.id === branchId)?.name ?? "Campus"}
        </div>
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700">
          Academic year: {years.find((year) => year.id === yearId)?.name ?? "Academic year"}
        </div>
      </> : <>
        <label className="text-sm font-medium text-slate-700">Campus
          <select required name="branch_id" value={branchId} onChange={(event) => {
            setBranchId(event.target.value);
            setClassId("");
            setTermId("");
          }} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-normal">
            {campuses.map((campus) => <option key={campus.id} value={campus.id}>{campus.name}</option>)}
          </select>
        </label>
        <label className="text-sm font-medium text-slate-700">Academic year
          <select required name="academic_year_id" value={yearId} onChange={(event) => {
            setYearId(event.target.value);
            setClassId("");
            setTermId("");
          }} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-normal">
            {years.filter((year) => year.status === "planned" || year.status === "active").map((year) => <option key={year.id} value={year.id}>{year.name}</option>)}
          </select>
        </label>
      </>}
      <label className="text-sm font-medium text-slate-700">Class
        <select required name="class_id" value={classId} onChange={(event) => setClassId(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-normal" disabled={lockedScope}>
          <option value="" disabled>Select a class</option>
          {visibleClasses.map((classroom) => <option key={classroom.id} value={classroom.id}>{classroom.name}</option>)}
        </select>
        {lockedScope && <input type="hidden" name="class_id" value={classId} />}
      </label>
      <label className="text-sm font-medium text-slate-700">Term (optional)
        <select name="term_id" value={termId} onChange={(event) => setTermId(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-normal" disabled={lockedScope}>
          <option value="">All year</option>
          {visibleTerms.map((term) => <option key={term.id} value={term.id}>{term.name}</option>)}
        </select>
        {lockedScope && <input type="hidden" name="term_id" value={termId} />}
      </label>
      <label className="text-sm font-medium text-slate-700 sm:col-span-2">Structure name
        <input required name="name" maxLength={160} defaultValue={initialStructure?.name ?? defaultStructureName ?? ""} placeholder="e.g. Junior High · 2026/27" className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal" />
      </label>
      <label className="text-sm font-medium text-slate-700">Effective from
        <input required name="effective_start" type="date" defaultValue={initialStructure?.effective_start ?? defaultEffectiveStart ?? years.find((year) => year.id === yearId)?.starts_on ?? ""} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal" />
      </label>
      <label className="text-sm font-medium text-slate-700">Effective to (optional)
        <input name="effective_end" type="date" defaultValue={initialStructure?.effective_end ?? ""} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal" />
      </label>
    </div>

    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-semibold text-slate-900">Fee items</h3>
          <p className="text-xs text-slate-500">Each item keeps a category and amount snapshot in this version.</p>
        </div>
        <button type="button" onClick={() => setItems((current) => [...current, createEmptyItem()])} disabled={items.length >= 100} className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">
          <Plus className="h-4 w-4" /> Add fee item
        </button>
      </div>
      {items.map((item, index) => {
        const selectedCategory = visibleCategories.find((category) => category.id === item.fee_category_id);
        const itemAccounts = visibleAccounts.filter((account) => account.branch_id === null || account.branch_id === branchId);
        return <article key={index} className="space-y-3 rounded-xl border border-slate-200 p-3">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-slate-800">Item {index + 1}</p>
            <button type="button" onClick={() => setItems((current) => current.filter((_, itemIndex) => itemIndex !== index))} disabled={items.length === 1} aria-label={`Remove fee item ${index + 1}`} className="rounded p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-40">
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-sm font-medium text-slate-700">Fee category
              <select required value={item.fee_category_id} onChange={(event) => {
                const category = visibleCategories.find((candidate) => candidate.id === event.target.value);
                updateItem(index, {
                  fee_category_id: event.target.value,
                  description: item.description || category?.name || "",
                  amount: item.amount || (category?.default_amount === null || category?.default_amount === undefined ? "" : String(category.default_amount)),
                  billing_frequency: category?.billing_frequency ?? item.billing_frequency,
                  fee_type: category?.fee_type ?? item.fee_type,
                  proration_method: category?.proration_method ?? item.proration_method,
                  refundable: category?.refundable ?? item.refundable,
                  income_account_id: category?.income_account_id ?? item.income_account_id,
                });
              }} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-normal">
                <option value="" disabled>Select a category</option>
                {visibleCategories.filter((category) => category.is_active).map((category) => <option key={category.id} value={category.id}>{category.name} · {category.code}</option>)}
              </select>
            </label>
            <label className="text-sm font-medium text-slate-700">Description
              <input required maxLength={160} value={item.description} onChange={(event) => updateItem(index, { description: event.target.value })} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal" />
            </label>
            <label className="text-sm font-medium text-slate-700">Amount
              <input required type="number" min="0.01" step="0.01" max="9999999999.99" value={item.amount} onChange={(event) => updateItem(index, { amount: event.target.value })} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal" />
            </label>
            <label className="text-sm font-medium text-slate-700">Billing frequency
              <select value={item.billing_frequency} onChange={(event) => updateItem(index, { billing_frequency: event.target.value as EditorItem["billing_frequency"] })} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-normal">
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
              <select value={item.fee_type} onChange={(event) => updateItem(index, { fee_type: event.target.value as EditorItem["fee_type"] })} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-normal">
                <option value="compulsory">Compulsory</option>
                <option value="optional">Optional</option>
                <option value="conditional">Conditional</option>
              </select>
            </label>
            <label className="text-sm font-medium text-slate-700">Income account override
              <select value={item.income_account_id} onChange={(event) => updateItem(index, { income_account_id: event.target.value })} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-normal">
                <option value="">Use category mapping</option>
                {itemAccounts.map((account) => <option key={account.id} value={account.id}>{account.code} · {account.name}</option>)}
              </select>
            </label>
            <label className="text-sm font-medium text-slate-700">Charge date (optional)
              <input type="date" value={item.due_on} onChange={(event) => updateItem(index, { due_on: event.target.value })} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal" />
            </label>
            <label className="text-sm font-medium text-slate-700">Payment deadline (optional)
              <input type="date" min={item.due_on || undefined} value={item.payment_deadline} onChange={(event) => updateItem(index, { payment_deadline: event.target.value })} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal" />
            </label>
            <label className="text-sm font-medium text-slate-700">Proration
              <select value={item.proration_method} onChange={(event) => updateItem(index, { proration_method: event.target.value as EditorItem["proration_method"] })} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-normal">
                <option value="none">None</option>
                <option value="days">Days</option>
                <option value="weeks">Weeks</option>
                <option value="months">Months</option>
              </select>
            </label>
            <label className="flex items-center gap-2 self-end rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700">
              <input type="checkbox" checked={item.refundable} onChange={(event) => updateItem(index, { refundable: event.target.checked })} className="h-4 w-4 rounded border-slate-300" />
              Refundable
            </label>
            <label className="flex items-center gap-2 self-end rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700">
              <input type="checkbox" checked={item.is_active} onChange={(event) => updateItem(index, { is_active: event.target.checked })} className="h-4 w-4 rounded border-slate-300" />
              Included in this structure
            </label>
            {item.fee_type === "conditional" && <label className="text-sm font-medium text-slate-700 sm:col-span-2">Eligibility rule (JSON object)
              <textarea rows={3} value={item.eligibility_rule} onChange={(event) => updateItem(index, { eligibility_rule: event.target.value })} placeholder='{"gender":"female"}' className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs font-normal" />
              <span className="mt-1 block text-xs font-normal text-slate-500">Supported fields: gender, student_ids (UUID array), and class_ids (UUID array).</span>
            </label>}
            {item.billing_frequency === "custom" && <label className="text-sm font-medium text-slate-700 sm:col-span-2">Custom billing dates (JSON array)
              <textarea rows={3} value={item.custom_schedule} onChange={(event) => updateItem(index, { custom_schedule: event.target.value })} placeholder='["2026-09-01","2027-01-05"]' className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs font-normal" />
            </label>}
            {selectedCategory?.description && <p className="text-xs text-slate-500 sm:col-span-2">{selectedCategory.description}</p>}
          </div>
        </article>;
      })}
      {jsonError && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">{jsonError}</p>}
    </section>

    <div className="flex justify-end gap-2 border-t border-slate-200 pt-4">
      <button type="submit" className="rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800">
        Save {isEditing ? "draft" : "structure"}
      </button>
    </div>
  </form>;
}
