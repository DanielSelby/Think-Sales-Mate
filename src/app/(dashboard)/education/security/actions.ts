"use server";

import { createHash, randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getAccessibleEducationCampuses } from "@/lib/education/access";
import { getCurrentOrgContext } from "@/lib/organizations/current";
import { getProductAppPath } from "@/lib/product-app-routes";
import { canTabPermission, requireTabPermission } from "@/lib/rbac/permissions";
import { createClient } from "@/lib/supabase/server";

const SECURITY_PATH = getProductAppPath("think-education", "/security");
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const VISITOR_CATEGORIES = [
  "parent_guardian",
  "supplier",
  "contractor",
  "government_official",
  "inspector",
  "alumni",
  "job_applicant",
  "general",
  "other",
] as const;
const MASKED_ID_PATTERN = /^[xX*#•●0-9 -]+$/;
const BADGE_TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;
const INCIDENT_CATEGORIES = [
  "unauthorized_entry",
  "suspicious_activity",
  "student_safety",
  "missing_badge",
  "property_damage",
  "theft",
  "security_threat",
  "unauthorized_pickup",
  "vehicle",
  "other",
] as const;

async function requireSecurityPermission(
  tab: "visitors" | "approvals" | "checkin" | "pickup" | "incidents",
  action: "create" | "approve" | "edit",
) {
  const context = await getCurrentOrgContext();
  if (!context) redirect("/login");
  await requireTabPermission("education_security", "security", tab, action);
  return context;
}

async function requireRestrictedSecurityPermission(action: "create" | "edit") {
  const context = await getCurrentOrgContext();
  if (!context) redirect("/login");
  await requireTabPermission("education_security_restricted", "restricted", "records", action);
  return context;
}

function formText(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

function parseStudentScope(value: string): { branchId: string; studentId: string } | null {
  const [branchId, studentId, extra] = value.split("|");
  return !extra && UUID_PATTERN.test(branchId ?? "") && UUID_PATTERN.test(studentId ?? "")
    ? { branchId, studentId }
    : null;
}

function dateTimeToIso(value: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null;
  const parsed = new Date(value);
  const [datePart, timePart] = value.split("T");
  const [year, month, day] = datePart.split("-").map(Number);
  const [hour, minute] = timePart.split(":").map(Number);
  if (Number.isNaN(parsed.getTime())
    || parsed.getFullYear() !== year
    || parsed.getMonth() + 1 !== month
    || parsed.getDate() !== day
    || parsed.getHours() !== hour
    || parsed.getMinutes() !== minute) return null;
  return parsed.toISOString();
}

function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function isValidMaskedId(value: string): boolean {
  return value.length <= 40
    && MASKED_ID_PATTERN.test(value)
    && /[xX*#•●]/.test(value)
    && (value.match(/[0-9]/g) ?? []).length <= 6;
}

function redirectForRpcError(
  error: { code?: string; message: string },
  operation: string,
): never {
  if (error.code === "22023") redirect(`${SECURITY_PATH}?error=invalid`);
  if (error.code === "42501") redirect(`${SECURITY_PATH}?error=permission`);
  if (error.code === "P0002") redirect(`${SECURITY_PATH}?error=notfound`);
  console.error(`Could not ${operation}:`, error.message);
  redirect(`${SECURITY_PATH}?error=save`);
}

export async function registerEducationSecurityVisit(formData: FormData): Promise<void> {
  const context = await requireSecurityPermission("visitors", "create");
  const branchId = formText(formData, "branch_id");
  const firstName = formText(formData, "first_name");
  const lastName = formText(formData, "last_name");
  const category = formText(formData, "visitor_category");
  const visitPurpose = formText(formData, "visit_purpose");
  const maskedIdReference = formText(formData, "identification_reference_masked");
  const arrivalAt = dateTimeToIso(formText(formData, "expected_arrival_at"));
  const departureValue = formText(formData, "expected_departure_at");
  const departureAt = departureValue ? dateTimeToIso(departureValue) : null;
  const workDescription = formText(formData, "work_description");

  if (!UUID_PATTERN.test(branchId)
    || !firstName || firstName.length > 100
    || !lastName || lastName.length > 100
    || !VISITOR_CATEGORIES.includes(category as (typeof VISITOR_CATEGORIES)[number])
    || !visitPurpose || visitPurpose.length > 1000
    || !arrivalAt
    || (departureValue !== "" && !departureAt)
    || (departureAt !== null && departureAt < arrivalAt)
    || workDescription.length > 1000
    || maskedIdReference.length > 40
    || (maskedIdReference !== "" && !isValidMaskedId(maskedIdReference))
    || (category === "contractor" && !workDescription)) {
    redirect(`${SECURITY_PATH}?error=invalid`);
  }

  const { campuses } = await getAccessibleEducationCampuses(context.orgId, context.userId);
  if (!campuses.some((campus) => campus.id === branchId)) {
    redirect(`${SECURITY_PATH}?error=permission`);
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("education_security_register_visit", {
    p_org_id: context.orgId,
    p_branch_id: branchId,
    p_first_name: firstName,
    p_last_name: lastName,
    p_visitor_category: category,
    p_phone: formText(formData, "phone") || null,
    p_email: formText(formData, "email") || null,
    p_organization_name: formText(formData, "organization_name") || null,
    p_identification_type: formText(formData, "identification_type") || null,
    p_identification_reference_masked: maskedIdReference || null,
    p_visit_purpose: visitPurpose,
    p_host_name: formText(formData, "host_name") || null,
    p_department: formText(formData, "department") || null,
    p_destination: formText(formData, "destination") || null,
    p_expected_arrival_at: arrivalAt,
    p_expected_departure_at: departureAt,
    p_contractor_company: formText(formData, "contractor_company") || null,
    p_work_description: workDescription || null,
    p_work_area: formText(formData, "work_area") || null,
    p_equipment_notes: formText(formData, "equipment_notes") || null,
    p_work_permit_reference: formText(formData, "work_permit_reference") || null,
    p_safety_induction_confirmed: formData.get("safety_induction_confirmed") === "on",
  });
  if (error) redirectForRpcError(error, "register the visitor");
  if (typeof data !== "string" || !data) {
    console.error("Visitor registration RPC returned no visit ID.");
    redirect(`${SECURITY_PATH}?error=save`);
  }

  revalidatePath(SECURITY_PATH);
  redirect(`${SECURITY_PATH}?created=1`);
}

export async function reviewEducationSecurityVisit(formData: FormData): Promise<void> {
  const context = await requireSecurityPermission("approvals", "approve");
  const visitId = formText(formData, "visit_id");
  const decision = formText(formData, "decision");
  const comments = formText(formData, "comments");
  if (!UUID_PATTERN.test(visitId)
    || !["approved", "rejected"].includes(decision)
    || comments.length > 2000
    || (decision === "rejected" && comments.length < 3)) {
    redirect(`${SECURITY_PATH}?error=invalid`);
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("education_security_review_visit", {
    p_org_id: context.orgId,
    p_visit_id: visitId,
    p_decision: decision,
    p_comments: comments || null,
  });
  if (error) redirectForRpcError(error, "review the visitor request");
  if (data !== true) {
    console.error("Visitor approval RPC did not confirm the status transition.");
    redirect(`${SECURITY_PATH}?error=save`);
  }

  revalidatePath(SECURITY_PATH);
  redirect(`${SECURITY_PATH}?updated=approval`);
}

export async function checkInEducationSecurityVisit(formData: FormData): Promise<void> {
  const context = await requireSecurityPermission("checkin", "edit");
  const visitId = formText(formData, "visit_id");
  if (!UUID_PATTERN.test(visitId)) redirect(`${SECURITY_PATH}?error=invalid`);

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("education_security_check_in_visit", {
    p_org_id: context.orgId,
    p_visit_id: visitId,
  });
  if (error) redirectForRpcError(error, "check in the visitor");
  if (data !== true) {
    console.error("Visitor check-in RPC did not confirm the status transition.");
    redirect(`${SECURITY_PATH}?error=save`);
  }

  revalidatePath(SECURITY_PATH);
  redirect(`${SECURITY_PATH}?updated=checkin`);
}

export async function checkOutEducationSecurityVisit(formData: FormData): Promise<void> {
  const context = await requireSecurityPermission("checkin", "edit");
  const visitId = formText(formData, "visit_id");
  const exitLocation = formText(formData, "exit_location");
  const explanation = formText(formData, "checkout_explanation");
  if (!UUID_PATTERN.test(visitId) || exitLocation.length > 200 || explanation.length > 1000) {
    redirect(`${SECURITY_PATH}?error=invalid`);
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("education_security_check_out_visit", {
    p_org_id: context.orgId,
    p_visit_id: visitId,
    p_exit_location: exitLocation || null,
    p_checkout_explanation: explanation || null,
  });
  if (error) redirectForRpcError(error, "check out the visitor");
  if (data !== true) {
    console.error("Visitor check-out RPC did not confirm the status transition.");
    redirect(`${SECURITY_PATH}?error=save`);
  }

  revalidatePath(SECURITY_PATH);
  redirect(`${SECURITY_PATH}?updated=checkout`);
}

export async function cancelEducationSecurityVisit(formData: FormData): Promise<void> {
  const context = await requireSecurityPermission("visitors", "edit");
  const visitId = formText(formData, "visit_id");
  const reason = formText(formData, "cancellation_reason");
  if (!UUID_PATTERN.test(visitId) || reason.length < 3 || reason.length > 1000) {
    redirect(`${SECURITY_PATH}?error=invalid`);
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("education_security_cancel_visit", {
    p_org_id: context.orgId,
    p_visit_id: visitId,
    p_reason: reason,
  });
  if (error) redirectForRpcError(error, "cancel the visitor's visit");
  if (data !== true) {
    console.error("Visitor cancellation RPC did not confirm the status transition.");
    redirect(`${SECURITY_PATH}?error=save`);
  }

  revalidatePath(SECURITY_PATH);
  redirect(`${SECURITY_PATH}?updated=cancelled`);
}

export async function issueEducationSecurityBadge(
  visitId: string,
): Promise<{ success: true; token: string } | { success: false; message: string }> {
  if (!UUID_PATTERN.test(visitId)) return { success: false, message: "Invalid visit." };
  const context = await getCurrentOrgContext();
  if (!context) return { success: false, message: "Sign in to issue a visitor badge." };
  if (!await canTabPermission("education_security", "security", "checkin", "edit")) {
    return { success: false, message: "You do not have permission to issue visitor badges." };
  }

  const token = randomBytes(32).toString("base64url");
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("education_security_issue_badge", {
    p_org_id: context.orgId,
    p_visit_id: visitId,
    p_token_hash: tokenHash,
  });
  if (error) {
    if (error.code === "42501") return { success: false, message: "You do not have badge access at this campus." };
    if (error.code === "P0002") return { success: false, message: "That visitor record was not found." };
    if (error.code === "22023") return { success: false, message: "A badge can only be issued to a checked-in visitor." };
    console.error("Could not issue the visitor badge:", error.message);
    return { success: false, message: "The visitor badge could not be issued." };
  }
  if (data !== true) {
    console.error("Visitor badge issuance RPC did not confirm the update.");
    return { success: false, message: "The visitor badge could not be issued." };
  }

  revalidatePath(SECURITY_PATH);
  return { success: true, token };
}

export async function returnEducationSecurityBadge(
  visitId: string,
): Promise<{ success: true } | { success: false; message: string }> {
  if (!UUID_PATTERN.test(visitId)) return { success: false, message: "Invalid visit." };
  const context = await getCurrentOrgContext();
  if (!context) return { success: false, message: "Sign in to record a badge return." };
  if (!await canTabPermission("education_security", "security", "checkin", "edit")) {
    return { success: false, message: "You do not have permission to record badge returns." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("education_security_return_badge", {
    p_org_id: context.orgId,
    p_visit_id: visitId,
  });
  if (error) {
    if (error.code === "42501") return { success: false, message: "You do not have badge access at this campus." };
    if (error.code === "P0002") return { success: false, message: "That visitor record was not found." };
    if (error.code === "22023") return { success: false, message: "There is no active badge to return for this visit." };
    console.error("Could not record the visitor badge return:", error.message);
    return { success: false, message: "The visitor badge return could not be recorded." };
  }
  if (data !== true) {
    console.error("Visitor badge return RPC did not confirm the update.");
    return { success: false, message: "The visitor badge return could not be recorded." };
  }

  revalidatePath(SECURITY_PATH);
  return { success: true };
}

export async function verifyEducationSecurityBadge(
  visitId: string,
  token: string,
): Promise<{ status: "valid" } | { status: "invalid" } | { status: "error"; message: string }> {
  if (!UUID_PATTERN.test(visitId) || !BADGE_TOKEN_PATTERN.test(token)) {
    return { status: "invalid" };
  }
  const context = await getCurrentOrgContext();
  if (!context) return { status: "error", message: "Sign in to verify a visitor badge." };
  if (!await canTabPermission("education_security", "security", "checkin", "edit")) {
    return { status: "error", message: "You do not have permission to verify visitor badges." };
  }

  const tokenHash = createHash("sha256").update(token).digest("hex");
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("education_security_verify_badge", {
    p_org_id: context.orgId,
    p_visit_id: visitId,
    p_token_hash: tokenHash,
  });
  if (error) {
    console.error("Could not verify the visitor badge:", error.message);
    return { status: "error", message: "The visitor badge could not be verified." };
  }
  if (data !== true) return { status: "invalid" };

  revalidatePath(SECURITY_PATH);
  return { status: "valid" };
}

export async function reportEducationSecurityIncident(formData: FormData): Promise<void> {
  const context = await requireSecurityPermission("incidents", "create");
  const branchId = formText(formData, "branch_id");
  const category = formText(formData, "category");
  const occurredAt = dateTimeToIso(formText(formData, "occurred_at"));
  const description = formText(formData, "description");
  const immediateAction = formText(formData, "immediate_action");
  const witnessInformation = formText(formData, "witness_information");
  const location = formText(formData, "location");
  const severity = formText(formData, "severity");
  if (!UUID_PATTERN.test(branchId)
    || !INCIDENT_CATEGORIES.includes(category as (typeof INCIDENT_CATEGORIES)[number])
    || !occurredAt
    || !description || description.length > 5000
    || immediateAction.length > 3000
    || witnessInformation.length > 2000
    || location.length > 200
    || !["low", "medium", "high", "critical"].includes(severity)) {
    redirect(`${SECURITY_PATH}?error=invalid`);
  }

  const { campuses } = await getAccessibleEducationCampuses(context.orgId, context.userId);
  if (!campuses.some((campus) => campus.id === branchId)) {
    redirect(`${SECURITY_PATH}?error=permission`);
  }
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("education_security_report_incident", {
    p_org_id: context.orgId,
    p_branch_id: branchId,
    p_category: category,
    p_location: location || null,
    p_occurred_at: occurredAt,
    p_description: description,
    p_immediate_action: immediateAction || null,
    p_witness_information: witnessInformation || null,
    p_severity: severity,
  });
  if (error) redirectForRpcError(error, "report the security incident");
  if (typeof data !== "string" || !data) {
    console.error("Incident reporting RPC returned no incident ID.");
    redirect(`${SECURITY_PATH}?error=save`);
  }

  revalidatePath(SECURITY_PATH);
  redirect(`${SECURITY_PATH}?created=incident`);
}

export async function updateEducationSecurityIncident(formData: FormData): Promise<void> {
  const incidentId = formText(formData, "incident_id");
  const eventType = formText(formData, "event_type");
  const note = formText(formData, "note");
  const resolutionSummary = formText(formData, "resolution_summary");
  const validEventTypes = ["reviewed", "assigned", "investigation_note", "escalated", "resolved", "closed"];
  if (!UUID_PATTERN.test(incidentId)
    || !validEventTypes.includes(eventType)
    || !note || note.length > 3000
    || resolutionSummary.length > 3000
    || (eventType === "resolved" && resolutionSummary.length < 3)) {
    redirect(`${SECURITY_PATH}?error=invalid`);
  }

  const context = eventType === "closed"
    ? await requireSecurityPermission("incidents", "approve")
    : await requireSecurityPermission("incidents", "edit");
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("education_security_update_incident", {
    p_org_id: context.orgId,
    p_incident_id: incidentId,
    p_event_type: eventType,
    p_note: note,
    p_resolution_summary: resolutionSummary || null,
  });
  if (error) redirectForRpcError(error, "update the security incident");
  if (data !== true) {
    console.error("Incident investigation RPC did not confirm the update.");
    redirect(`${SECURITY_PATH}?error=save`);
  }

  revalidatePath(SECURITY_PATH);
  redirect(`${SECURITY_PATH}?updated=incident`);
}

export async function createEducationSecurityRestriction(formData: FormData): Promise<void> {
  const context = await requireRestrictedSecurityPermission("create");
  const branchId = formText(formData, "branch_id");
  const personName = formText(formData, "person_name");
  const maskedIdReference = formText(formData, "identification_reference_masked");
  const classification = formText(formData, "authorized_classification");
  const effectiveOn = formText(formData, "effective_on");
  const reviewOn = formText(formData, "review_on");
  const decisionNote = formText(formData, "decision_note");
  if (!UUID_PATTERN.test(branchId)
    || !personName || personName.length > 200
    || (maskedIdReference !== "" && !isValidMaskedId(maskedIdReference))
    || !classification || classification.length > 500
    || !isValidDate(effectiveOn) || !isValidDate(reviewOn) || reviewOn < effectiveOn
    || !decisionNote || decisionNote.length > 2000) {
    redirect(`${SECURITY_PATH}?error=invalid`);
  }

  const { campuses } = await getAccessibleEducationCampuses(context.orgId, context.userId);
  if (!campuses.some((campus) => campus.id === branchId)) {
    redirect(`${SECURITY_PATH}?error=permission`);
  }
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("education_security_create_restriction", {
    p_org_id: context.orgId,
    p_branch_id: branchId,
    p_person_name: personName,
    p_identification_reference_masked: maskedIdReference || null,
    p_authorized_classification: classification,
    p_effective_on: effectiveOn,
    p_review_on: reviewOn,
    p_decision_note: decisionNote,
  });
  if (error) redirectForRpcError(error, "create the restricted-access record");
  if (typeof data !== "string" || !data) {
    console.error("Restricted-access creation RPC returned no record ID.");
    redirect(`${SECURITY_PATH}?error=save`);
  }

  revalidatePath(SECURITY_PATH);
  redirect(`${SECURITY_PATH}?created=restriction`);
}

export async function updateEducationSecurityRestriction(formData: FormData): Promise<void> {
  const context = await requireRestrictedSecurityPermission("edit");
  const restrictionId = formText(formData, "restriction_id");
  const eventType = formText(formData, "event_type");
  const note = formText(formData, "note");
  const reviewOn = formText(formData, "review_on");
  if (!UUID_PATTERN.test(restrictionId)
    || !["reviewed", "renewed", "revoked", "expired"].includes(eventType)
    || !note || note.length > 2000
    || (eventType === "renewed" && !isValidDate(reviewOn))
    || (eventType !== "renewed" && reviewOn !== "" && !isValidDate(reviewOn))) {
    redirect(`${SECURITY_PATH}?error=invalid`);
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("education_security_update_restriction", {
    p_org_id: context.orgId,
    p_restriction_id: restrictionId,
    p_event_type: eventType,
    p_note: note,
    p_review_on: eventType === "renewed" ? reviewOn : null,
  });
  if (error) redirectForRpcError(error, "update the restricted-access record");
  if (data !== true) {
    console.error("Restricted-access update RPC did not confirm the update.");
    redirect(`${SECURITY_PATH}?error=save`);
  }

  revalidatePath(SECURITY_PATH);
  redirect(`${SECURITY_PATH}?updated=restriction`);
}

export async function saveEducationSecurityApprovalSetting(formData: FormData): Promise<void> {
  const context = await requireSecurityPermission("visitors", "edit");
  const branchId = formText(formData, "branch_id");
  const visitorCategory = formText(formData, "visitor_category");
  const destination = formText(formData, "destination") || "*";
  const approvalRequired = formText(formData, "approval_required");
  if (!UUID_PATTERN.test(branchId)
    || !VISITOR_CATEGORIES.includes(visitorCategory as (typeof VISITOR_CATEGORIES)[number])
    || destination.length > 200
    || !["true", "false"].includes(approvalRequired)) {
    redirect(`${SECURITY_PATH}?error=invalid`);
  }

  const { campuses } = await getAccessibleEducationCampuses(context.orgId, context.userId);
  if (!campuses.some((campus) => campus.id === branchId)) {
    redirect(`${SECURITY_PATH}?error=permission`);
  }
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("education_security_save_approval_setting", {
    p_org_id: context.orgId,
    p_branch_id: branchId,
    p_visitor_category: visitorCategory,
    p_destination: destination,
    p_approval_required: approvalRequired === "true",
  });
  if (error) redirectForRpcError(error, "save visitor approval settings");
  if (data !== true) {
    console.error("Visitor approval settings RPC did not confirm the update.");
    redirect(`${SECURITY_PATH}?error=save`);
  }

  revalidatePath(SECURITY_PATH);
  redirect(`${SECURITY_PATH}?updated=approval-setting`);
}

export async function recordEducationSecurityMuster(formData: FormData): Promise<void> {
  const context = await requireSecurityPermission("checkin", "edit");
  const visitId = formText(formData, "visit_id");
  const musterStatus = formText(formData, "muster_status");
  const musterLocation = formText(formData, "muster_location");
  const notes = formText(formData, "notes");
  if (!UUID_PATTERN.test(visitId)
    || !["accounted_for", "unaccounted_for", "not_applicable"].includes(musterStatus)
    || musterLocation.length > 200
    || !notes || notes.length > 1000) {
    redirect(`${SECURITY_PATH}?error=invalid`);
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("education_security_record_muster", {
    p_org_id: context.orgId,
    p_visit_id: visitId,
    p_muster_status: musterStatus,
    p_muster_location: musterLocation || null,
    p_notes: notes,
  });
  if (error) redirectForRpcError(error, "record the visitor muster status");
  if (typeof data !== "string" || !data) {
    console.error("Visitor muster RPC returned no event ID.");
    redirect(`${SECURITY_PATH}?error=save`);
  }

  revalidatePath(SECURITY_PATH);
  redirect(`${SECURITY_PATH}?updated=muster`);
}

export async function linkEducationSecurityContractorSupplier(formData: FormData): Promise<void> {
  const context = await requireSecurityPermission("visitors", "edit");
  const visitId = formText(formData, "visit_id");
  const supplierIdValue = formText(formData, "supplier_id");
  if (!UUID_PATTERN.test(visitId)
    || (supplierIdValue !== "" && !UUID_PATTERN.test(supplierIdValue))) {
    redirect(`${SECURITY_PATH}?error=invalid`);
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("education_security_link_contractor_supplier", {
    p_org_id: context.orgId,
    p_visit_id: visitId,
    p_supplier_id: supplierIdValue || null,
  });
  if (error) redirectForRpcError(error, "link the contractor visit to a supplier");
  if (data !== true) {
    console.error("Contractor supplier-link RPC did not confirm the update.");
    redirect(`${SECURITY_PATH}?error=save`);
  }

  revalidatePath(SECURITY_PATH);
  redirect(`${SECURITY_PATH}?updated=contractor-supplier`);
}

export async function createEducationSecurityPickupAuthorization(formData: FormData): Promise<void> {
  const context = await requireSecurityPermission("pickup", "edit");
  const studentScope = parseStudentScope(formText(formData, "student_scope"));
  const branchId = studentScope?.branchId ?? "";
  const studentId = studentScope?.studentId ?? "";
  const authorizedPersonName = formText(formData, "authorized_person_name");
  const relationshipToStudent = formText(formData, "relationship_to_student");
  const guardianRelationshipId = formText(formData, "guardian_relationship_id");
  const maskedIdReference = formText(formData, "identification_reference_masked");
  const validFrom = formText(formData, "valid_from");
  const validUntilValue = formText(formData, "valid_until");
  const validUntil = validUntilValue || null;
  const notes = formText(formData, "authorization_notes");
  if (!UUID_PATTERN.test(branchId)
    || !UUID_PATTERN.test(studentId)
    || (guardianRelationshipId !== "" && !UUID_PATTERN.test(guardianRelationshipId))
    || authorizedPersonName.length > 200
    || relationshipToStudent.length > 80
    || (!guardianRelationshipId && (!authorizedPersonName || !relationshipToStudent))
    || !isValidMaskedId(maskedIdReference)
    || !isValidDate(validFrom)
    || (validUntil !== null && (!isValidDate(validUntil) || validUntil < validFrom))
    || formText(formData, "contact_phone").length > 40
    || notes.length > 1000) {
    redirect(`${SECURITY_PATH}?error=invalid`);
  }

  const { campuses } = await getAccessibleEducationCampuses(context.orgId, context.userId);
  if (!campuses.some((campus) => campus.id === branchId)) {
    redirect(`${SECURITY_PATH}?error=permission`);
  }
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("education_security_create_pickup_authorization", {
    p_org_id: context.orgId,
    p_branch_id: branchId,
    p_student_id: studentId,
    p_authorized_person_name: authorizedPersonName,
    p_relationship_to_student: relationshipToStudent,
    p_contact_phone: formText(formData, "contact_phone") || null,
    p_identification_reference_masked: maskedIdReference,
    p_valid_from: validFrom,
    p_valid_until: validUntil,
    p_authorization_notes: notes || null,
    p_guardian_relationship_id: guardianRelationshipId || null,
  });
  if (error) redirectForRpcError(error, "create the pickup authorization");
  if (typeof data !== "string" || !data) {
    console.error("Pickup authorization RPC returned no authorization ID.");
    redirect(`${SECURITY_PATH}?error=save`);
  }

  revalidatePath(SECURITY_PATH);
  redirect(`${SECURITY_PATH}?created=pickup-auth`);
}

export async function revokeEducationSecurityPickupAuthorization(formData: FormData): Promise<void> {
  const context = await requireSecurityPermission("pickup", "edit");
  const authorizationId = formText(formData, "authorization_id");
  if (!UUID_PATTERN.test(authorizationId)) redirect(`${SECURITY_PATH}?error=invalid`);

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("education_security_revoke_pickup_authorization", {
    p_org_id: context.orgId,
    p_authorization_id: authorizationId,
  });
  if (error) redirectForRpcError(error, "revoke the pickup authorization");
  if (data !== true) {
    console.error("Pickup authorization revocation RPC did not confirm the transition.");
    redirect(`${SECURITY_PATH}?error=save`);
  }

  revalidatePath(SECURITY_PATH);
  redirect(`${SECURITY_PATH}?updated=pickup-revoked`);
}

export async function recordEducationSecurityPickupVerification(formData: FormData): Promise<void> {
  const context = await requireSecurityPermission("pickup", "create");
  const studentScope = parseStudentScope(formText(formData, "student_scope"));
  const branchId = studentScope?.branchId ?? "";
  const studentId = studentScope?.studentId ?? "";
  const idempotencyKey = formText(formData, "idempotency_key");
  const authorizationId = formText(formData, "authorization_id");
  const pickupPersonName = formText(formData, "pickup_person_name");
  const maskedIdReference = formText(formData, "verification_reference_masked");
  const notes = formText(formData, "notes");
  const emergencyException = formData.get("emergency_exception") === "on";
  const identityChecked = formData.get("identity_checked") === "on";
  if (!UUID_PATTERN.test(branchId)
    || !UUID_PATTERN.test(studentId)
    || !UUID_PATTERN.test(idempotencyKey)
    || (authorizationId !== "" && !UUID_PATTERN.test(authorizationId))
    || !pickupPersonName || pickupPersonName.length > 200
    || (maskedIdReference !== "" && !isValidMaskedId(maskedIdReference))
    || notes.length > 1000
    || (emergencyException && (!identityChecked || !maskedIdReference || notes.length < 5))) {
    redirect(`${SECURITY_PATH}?error=invalid`);
  }

  const { campuses } = await getAccessibleEducationCampuses(context.orgId, context.userId);
  if (!campuses.some((campus) => campus.id === branchId)) {
    redirect(`${SECURITY_PATH}?error=permission`);
  }
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("education_security_verify_pickup", {
    p_org_id: context.orgId,
    p_branch_id: branchId,
    p_student_id: studentId,
    p_idempotency_key: idempotencyKey,
    p_authorization_id: authorizationId || null,
    p_pickup_person_name: pickupPersonName,
    p_identity_checked: identityChecked,
    p_verification_reference_masked: maskedIdReference || null,
    p_notes: notes || null,
    p_emergency_exception: emergencyException,
  });
  if (error) redirectForRpcError(error, "record the pickup verification");
  if (typeof data !== "string" || !["authorized", "denied", "emergency_exception"].includes(data)) {
    console.error("Pickup verification RPC returned an invalid outcome.");
    redirect(`${SECURITY_PATH}?error=save`);
  }

  revalidatePath(SECURITY_PATH);
  redirect(`${SECURITY_PATH}?pickup=${data}`);
}
