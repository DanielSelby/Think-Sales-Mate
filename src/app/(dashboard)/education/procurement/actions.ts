"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getAccessibleEducationCampuses } from "@/lib/education/access";
import { getCurrentOrgContext } from "@/lib/organizations/current";
import { recordAuditEvent } from "@/lib/audit/record-audit-event";
import { requireTabPermission } from "@/lib/rbac/permissions";
import { createClient } from "@/lib/supabase/server";
import type { SupplierStatus } from "@/types/database";

const PROCUREMENT_PATH = "/education/procurement";
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const SUPPLIER_STATUSES: SupplierStatus[] = ["active", "inactive", "blacklisted"];

type ProcurementTab = "requests" | "approvals" | "purchase_orders" | "goods_receipts" | "invoices" | "suppliers";
type ProcurementAction = "view" | "create" | "edit" | "approve";
type ProcurementAccessResult =
  | { ok: false; error: string }
  | {
    ok: true;
    context: NonNullable<Awaited<ReturnType<typeof getCurrentOrgContext>>>;
    campuses: Awaited<ReturnType<typeof getAccessibleEducationCampuses>>["campuses"];
  };

export type ProcurementActionResult =
  | { ok: true; id: string }
  | { ok: false; error: string };

async function getAuthorizedProcurementContext(
  tab: ProcurementTab,
  action: ProcurementAction,
): Promise<ProcurementAccessResult> {
  await requireTabPermission("education_procurement", "procurement", tab, action);
  const context = await getCurrentOrgContext();
  if (!context) return { ok: false, error: "No active organization." };
  const { campuses } = await getAccessibleEducationCampuses(context.orgId, context.userId);
  if (!campuses.length) return { ok: false, error: "No accessible active education campuses were found." };
  return { ok: true, context, campuses };
}

function isValidDate(value: string): boolean {
  if (!DATE_PATTERN.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function invalid(message: string): ProcurementActionResult {
  return { ok: false, error: message };
}

function actionFailure(error: { message: string } | null, fallback: string): ProcurementActionResult {
  return error ? { ok: false, error: error.message } : { ok: false, error: fallback };
}

function revalidateProcurementViews() {
  revalidatePath(PROCUREMENT_PATH);
  revalidatePath("/education/approvals");
  revalidatePath("/purchases");
  revalidatePath("/inventory");
}

export interface ProcurementRequestInput {
  branchId: string;
  supplierId: string;
  title: string;
  justification: string;
  neededBy: string | null;
  items: Array<{
    productId: string;
    description: string;
    quantity: number;
    unit: string;
    estimatedUnitPrice: number;
  }>;
}

export async function createEducationProcurementRequest(
  input: ProcurementRequestInput,
): Promise<ProcurementActionResult> {
  const access = await getAuthorizedProcurementContext("requests", "create");
  if (!access.ok) return invalid(access.error);
  const { context, campuses } = access;
  const title = input.title.trim();
  const justification = input.justification.trim();
  if (!campuses.some((campus) => campus.id === input.branchId)
    || !UUID_PATTERN.test(input.supplierId)
    || title.length < 1 || title.length > 160
    || justification.length < 1 || justification.length > 2000
    || (input.neededBy !== null && !isValidDate(input.neededBy))
    || input.items.length < 1 || input.items.length > 100) {
    return invalid("Check the campus, supplier, request details, date, and line items.");
  }
  if (input.items.some((item) => !UUID_PATTERN.test(item.productId)
    || !item.description.trim() || item.description.trim().length > 240
    || !item.unit.trim() || item.unit.trim().length > 32
    || !Number.isFinite(item.quantity) || item.quantity <= 0
    || !Number.isFinite(item.estimatedUnitPrice) || item.estimatedUnitPrice < 0)) {
    return invalid("Every request line needs a valid product, description, unit, quantity, and estimated price.");
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("education_procurement_create_request", {
    p_org_id: context.orgId,
    p_branch_id: input.branchId,
    p_supplier_id: input.supplierId,
    p_title: title,
    p_justification: justification,
    p_needed_by: input.neededBy,
    p_items: input.items.map((item) => ({
      product_id: item.productId,
      description: item.description.trim(),
      quantity: item.quantity,
      unit: item.unit.trim(),
      estimated_unit_price: item.estimatedUnitPrice,
    })),
  });
  if (error) return actionFailure(error, "Could not create the procurement request.");
  if (typeof data !== "string" || !data) return actionFailure(null, "Could not create the procurement request.");
  revalidateProcurementViews();
  return { ok: true, id: data };
}

export async function submitEducationProcurementRequest(requestId: string): Promise<ProcurementActionResult> {
  const access = await getAuthorizedProcurementContext("requests", "edit");
  if (!access.ok) return invalid(access.error);
  if (!UUID_PATTERN.test(requestId)) return invalid("Choose a valid procurement request.");
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("education_procurement_submit_request", {
    p_org_id: access.context.orgId,
    p_request_id: requestId,
  });
  if (error) return actionFailure(error, "Could not submit the procurement request.");
  if (typeof data !== "string" || !data) return actionFailure(null, "Could not submit the procurement request.");
  revalidateProcurementViews();
  return { ok: true, id: data };
}

export async function reviewEducationProcurementRequest(
  requestId: string,
  decision: "approved" | "rejected",
  note: string,
): Promise<ProcurementActionResult> {
  const access = await getAuthorizedProcurementContext("approvals", "approve");
  if (!access.ok) return invalid(access.error);
  const trimmedNote = note.trim();
  if (!UUID_PATTERN.test(requestId) || !["approved", "rejected"].includes(decision)
    || trimmedNote.length > 2000 || (decision === "rejected" && trimmedNote.length < 3)) {
    return invalid("Choose a valid decision and provide a reason when rejecting.");
  }
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("education_procurement_review_request", {
    p_org_id: access.context.orgId,
    p_request_id: requestId,
    p_decision: decision,
    p_note: trimmedNote || null,
  });
  if (error) return actionFailure(error, "Could not review the procurement request.");
  if (typeof data !== "string" || !data) return actionFailure(null, "Could not review the procurement request.");
  revalidateProcurementViews();
  return { ok: true, id: data };
}

export async function reviewEducationProcurementRequestFromForm(formData: FormData): Promise<void> {
  const requestId = String(formData.get("request_id") ?? "").trim();
  const decision = String(formData.get("decision") ?? "");
  const note = String(formData.get("note") ?? "");
  if (decision !== "approved" && decision !== "rejected") {
    redirect("/education/approvals?procurementError=invalid");
  }
  const result = await reviewEducationProcurementRequest(requestId, decision, note);
  if (!result.ok) redirect("/education/approvals?procurementError=save");
  redirect(`/education/approvals?procurementReviewed=${decision}`);
}

export interface ReceiveProcurementInput {
  purchaseId: string;
  deliveryReference: string;
  notes: string;
  items: Array<{ purchaseItemId: string; quantity: number; notes: string }>;
}

export async function receiveEducationProcurementGoods(
  input: ReceiveProcurementInput,
): Promise<ProcurementActionResult> {
  const access = await getAuthorizedProcurementContext("goods_receipts", "create");
  if (!access.ok) return invalid(access.error);
  if (!UUID_PATTERN.test(input.purchaseId) || input.deliveryReference.length > 120
    || input.notes.length > 2000 || input.items.length < 1 || input.items.length > 100
    || new Set(input.items.map((item) => item.purchaseItemId)).size !== input.items.length
    || input.items.some((item) => !UUID_PATTERN.test(item.purchaseItemId)
      || !Number.isFinite(item.quantity) || item.quantity <= 0 || item.notes.length > 500)) {
    return invalid("Check the delivery reference, notes, and quantities to receive.");
  }
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("education_procurement_receive_goods", {
    p_org_id: access.context.orgId,
    p_purchase_id: input.purchaseId,
    p_delivery_reference: input.deliveryReference.trim() || null,
    p_notes: input.notes.trim() || null,
    p_items: input.items.map((item) => ({
      purchase_item_id: item.purchaseItemId,
      quantity: item.quantity,
      notes: item.notes.trim() || null,
    })),
  });
  if (error) return actionFailure(error, "Could not record this goods receipt.");
  if (typeof data !== "string" || !data) return actionFailure(null, "Could not record this goods receipt.");
  revalidateProcurementViews();
  return { ok: true, id: data };
}

export interface SupplierInvoiceInput {
  purchaseId: string;
  invoiceNumber: string;
  invoiceDate: string;
  dueDate: string | null;
  taxAmount: number;
  discountAmount: number;
  shippingAmount: number;
  total: number;
  notes: string;
  items: Array<{ purchaseItemId: string; quantity: number; unitPrice: number }>;
}

export async function recordEducationSupplierInvoice(
  input: SupplierInvoiceInput,
): Promise<ProcurementActionResult> {
  const access = await getAuthorizedProcurementContext("invoices", "create");
  if (!access.ok) return invalid(access.error);
  if (!UUID_PATTERN.test(input.purchaseId) || input.invoiceNumber.trim().length < 1
    || input.invoiceNumber.trim().length > 120 || !isValidDate(input.invoiceDate)
    || (input.dueDate !== null && !isValidDate(input.dueDate))
    || (input.dueDate !== null && input.dueDate < input.invoiceDate)
    || !Number.isFinite(input.taxAmount) || input.taxAmount < 0
    || !Number.isFinite(input.discountAmount) || input.discountAmount < 0
    || !Number.isFinite(input.shippingAmount) || input.shippingAmount < 0
    || !Number.isFinite(input.total) || input.total <= 0
    || input.notes.length > 2000 || input.items.length < 1 || input.items.length > 100
    || new Set(input.items.map((item) => item.purchaseItemId)).size !== input.items.length
    || input.items.some((item) => !UUID_PATTERN.test(item.purchaseItemId)
      || !Number.isFinite(item.quantity) || item.quantity <= 0
      || !Number.isFinite(item.unitPrice) || item.unitPrice < 0)) {
    return invalid("Check the invoice details and line items.");
  }
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("education_procurement_record_supplier_invoice", {
    p_org_id: access.context.orgId,
    p_purchase_id: input.purchaseId,
    p_invoice_number: input.invoiceNumber.trim(),
    p_invoice_date: input.invoiceDate,
    p_due_date: input.dueDate,
    p_tax_amount: input.taxAmount,
    p_discount_amount: input.discountAmount,
    p_shipping_amount: input.shippingAmount,
    p_total: input.total,
    p_notes: input.notes.trim() || null,
    p_items: input.items.map((item) => ({
      purchase_item_id: item.purchaseItemId,
      quantity: item.quantity,
      unit_price: item.unitPrice,
    })),
  });
  if (error) return actionFailure(error, "Could not record the supplier invoice.");
  if (typeof data !== "string" || !data) return actionFailure(null, "Could not record the supplier invoice.");
  revalidateProcurementViews();
  return { ok: true, id: data };
}

export async function reviewEducationSupplierInvoice(
  invoiceId: string,
  decision: "approved" | "rejected",
  note: string,
): Promise<ProcurementActionResult> {
  const access = await getAuthorizedProcurementContext("invoices", "approve");
  if (!access.ok) return invalid(access.error);
  const trimmedNote = note.trim();
  if (!UUID_PATTERN.test(invoiceId) || !["approved", "rejected"].includes(decision)
    || trimmedNote.length > 2000 || (decision === "rejected" && trimmedNote.length < 3)) {
    return invalid("Choose a valid decision and provide a reason when rejecting.");
  }
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("education_procurement_review_supplier_invoice", {
    p_org_id: access.context.orgId,
    p_invoice_id: invoiceId,
    p_decision: decision,
    p_note: trimmedNote || null,
  });
  if (error) return actionFailure(error, "Could not review the supplier invoice.");
  if (typeof data !== "string" || !data) return actionFailure(null, "Could not review the supplier invoice.");
  revalidateProcurementViews();
  return { ok: true, id: data };
}

export async function reviewEducationSupplierInvoiceFromForm(formData: FormData): Promise<void> {
  const invoiceId = String(formData.get("invoice_id") ?? "").trim();
  const decision = String(formData.get("decision") ?? "");
  const note = String(formData.get("note") ?? "");
  if (decision !== "approved" && decision !== "rejected") {
    redirect("/education/approvals?procurementError=invalid");
  }
  const result = await reviewEducationSupplierInvoice(invoiceId, decision, note);
  if (!result.ok) redirect("/education/approvals?procurementError=save");
  redirect(`/education/approvals?procurementReviewed=${decision}`);
}

export async function voidDisputedEducationSupplierInvoice(
  invoiceId: string,
  note: string,
): Promise<ProcurementActionResult> {
  const access = await getAuthorizedProcurementContext("invoices", "edit");
  if (!access.ok) return invalid(access.error);
  const trimmedNote = note.trim();
  if (!UUID_PATTERN.test(invoiceId) || trimmedNote.length < 3 || trimmedNote.length > 2000) {
    return invalid("Provide a correction note before voiding this disputed invoice.");
  }
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("education_procurement_void_disputed_invoice", {
    p_org_id: access.context.orgId,
    p_invoice_id: invoiceId,
    p_note: trimmedNote,
  });
  if (error) return actionFailure(error, "Could not void the disputed invoice.");
  if (typeof data !== "string" || !data) return actionFailure(null, "Could not void the disputed invoice.");
  revalidateProcurementViews();
  return { ok: true, id: data };
}

export async function payEducationSupplierInvoice(
  invoiceId: string,
  bankAccountId: string,
  amount: number,
  requestKey: string,
): Promise<ProcurementActionResult> {
  const access = await getAuthorizedProcurementContext("invoices", "edit");
  if (!access.ok) return invalid(access.error);
  if (!UUID_PATTERN.test(invoiceId) || !UUID_PATTERN.test(bankAccountId)
    || !UUID_PATTERN.test(requestKey) || !Number.isFinite(amount) || amount <= 0) {
    return invalid("Check the payment account and amount.");
  }
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("education_procurement_record_supplier_payment", {
    p_org_id: access.context.orgId,
    p_invoice_id: invoiceId,
    p_bank_account_id: bankAccountId,
    p_amount: amount,
    p_request_key: requestKey,
  });
  if (error) return actionFailure(error, "Could not record the supplier payment.");
  if (typeof data !== "string" || !data) return actionFailure(null, "Could not record the supplier payment.");
  revalidateProcurementViews();
  return { ok: true, id: data };
}

export interface EducationSupplierInput {
  name: string;
  contactPerson: string;
  phone: string;
  email: string;
  category: string;
  country: string;
  paymentTerms: string;
  address: string;
}

export async function saveEducationSupplier(
  supplierId: string | null,
  input: EducationSupplierInput,
): Promise<ProcurementActionResult> {
  const access = await getAuthorizedProcurementContext(
    "suppliers",
    supplierId ? "edit" : "create",
  );
  if (!access.ok) return invalid(access.error);
  const name = input.name.trim();
  const email = input.email.trim();
  if (name.length < 1 || name.length > 200
    || input.contactPerson.length > 200 || input.phone.length > 80
    || email.length > 254 || (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    || input.category.length > 120 || input.country.length > 120
    || input.paymentTerms.length > 120 || input.address.length > 1000
    || (supplierId !== null && !UUID_PATTERN.test(supplierId))) {
    return invalid("Check the supplier details and email address.");
  }
  const supabase = await createClient();
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user) return invalid("You must be signed in to save supplier details.");

  const values = {
    name,
    contact_person: input.contactPerson.trim() || null,
    phone: input.phone.trim() || null,
    email: email || null,
    category: input.category.trim() || null,
    country: input.country.trim() || null,
    payment_terms: input.paymentTerms.trim() || null,
    address: input.address.trim() || null,
  };
  const { data: supplier, error } = supplierId
    ? await supabase.from("suppliers").update(values)
      .eq("org_id", access.context.orgId).eq("id", supplierId)
      .select("id, name")
      .maybeSingle()
    : await supabase.from("suppliers").insert({
      org_id: access.context.orgId,
      ...values,
      currency: access.context.currency,
      created_by: userData.user.id,
    }).select("id, name").single();
  if (error || !supplier) return actionFailure(error, "Could not save supplier details.");

  const audit = await recordAuditEvent(supabase, {
    orgId: access.context.orgId,
    actorId: userData.user.id,
    action: supplierId ? "education_procurement_supplier_updated" : "education_procurement_supplier_created",
    entityType: "suppliers",
    entityId: supplier.id,
    module: "Think Education Procurement",
    description: supplierId ? "Updated supplier contact details" : "Created a supplier",
    newValues: { name: supplier.name },
  });
  if (audit.error) return invalid(audit.error);
  revalidateProcurementViews();
  revalidatePath("/purchases/suppliers");
  return { ok: true, id: supplier.id };
}

export async function setEducationSupplierStatus(
  supplierId: string,
  status: SupplierStatus,
): Promise<ProcurementActionResult> {
  const access = await getAuthorizedProcurementContext("suppliers", "edit");
  if (!access.ok) return invalid(access.error);
  if (!UUID_PATTERN.test(supplierId) || !SUPPLIER_STATUSES.includes(status)) {
    return invalid("Choose a valid supplier status.");
  }
  const supabase = await createClient();
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user) return invalid("You must be signed in to change supplier status.");
  const { data: supplier, error } = await supabase.from("suppliers")
    .update({ status })
    .eq("org_id", access.context.orgId)
    .eq("id", supplierId)
    .select("id, name")
    .maybeSingle();
  if (error || !supplier) return actionFailure(error, "Could not update the supplier status.");
  const audit = await recordAuditEvent(supabase, {
    orgId: access.context.orgId,
    actorId: userData.user.id,
    action: "supplier.status_changed",
    entityType: "suppliers",
    entityId: supplier.id,
    module: "Think Education Procurement",
    description: `Changed supplier status to ${status}`,
    newValues: { name: supplier.name, status },
  });
  if (audit.error) return invalid(audit.error);
  revalidateProcurementViews();
  revalidatePath("/purchases/suppliers");
  return { ok: true, id: supplier.id };
}

