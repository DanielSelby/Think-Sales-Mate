import { randomUUID } from "node:crypto";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { ArrowLeft, ShieldAlert, ShieldCheck, Users } from "lucide-react";
import { getAccessibleEducationCampuses } from "@/lib/education/access";
import { getCurrentOrgContext } from "@/lib/organizations/current";
import { canTabPermission } from "@/lib/rbac/permissions";
import { createClient } from "@/lib/supabase/server";
import { getProductAppPath } from "@/lib/product-app-routes";
import {
  checkInEducationSecurityVisit,
  checkOutEducationSecurityVisit,
  cancelEducationSecurityVisit,
  createEducationSecurityRestriction,
  createEducationSecurityPickupAuthorization,
  registerEducationSecurityVisit,
  recordEducationSecurityPickupVerification,
  reportEducationSecurityIncident,
  revokeEducationSecurityPickupAuthorization,
  reviewEducationSecurityVisit,
  recordEducationSecurityMuster,
  linkEducationSecurityContractorSupplier,
  saveEducationSecurityApprovalSetting,
  updateEducationSecurityIncident,
  updateEducationSecurityRestriction,
} from "./actions";
import { SecurityVisitorBadgeControls } from "./security-visitor-badge-controls";

type SearchParams = Record<string, string | string[] | undefined>;

const SECURITY_VISITOR_CATEGORIES = [
  ["parent_guardian", "Parent / guardian"],
  ["supplier", "Supplier"],
  ["contractor", "Contractor"],
  ["government_official", "Government official"],
  ["inspector", "Inspector"],
  ["alumni", "Alumni"],
  ["job_applicant", "Job applicant"],
  ["general", "General"],
  ["other", "Other"],
] as const;

export default async function EducationSecurityPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const context = await getCurrentOrgContext();
  if (!context) redirect("/login");

  const [
    canViewDashboard,
    canViewVisitors,
    canCreateVisitors,
    canEditVisitors,
    canApproveVisitors,
    canCheckInOut,
    canViewPickups,
    canCreatePickupRecords,
    canEditPickupRecords,
    canApprovePickups,
    canViewPickupStudents,
    canViewGuardianRelationships,
    canViewIncidents,
    canCreateIncidents,
    canEditIncidents,
    canApproveIncidents,
    canViewRestricted,
    canCreateRestricted,
    canEditRestricted,
  ] = await Promise.all([
    canTabPermission("education_security", "security", "dashboard", "view"),
    canTabPermission("education_security", "security", "visitors", "view"),
    canTabPermission("education_security", "security", "visitors", "create"),
    canTabPermission("education_security", "security", "visitors", "edit"),
    canTabPermission("education_security", "security", "approvals", "approve"),
    canTabPermission("education_security", "security", "checkin", "edit"),
    canTabPermission("education_security", "security", "pickup", "view"),
    canTabPermission("education_security", "security", "pickup", "create"),
    canTabPermission("education_security", "security", "pickup", "edit"),
    canTabPermission("education_security", "security", "pickup", "approve"),
    canTabPermission("education_students", "students", "list", "view"),
    canTabPermission("education_guardians", "guardians", "directory", "view"),
    canTabPermission("education_security", "security", "incidents", "view"),
    canTabPermission("education_security", "security", "incidents", "create"),
    canTabPermission("education_security", "security", "incidents", "edit"),
    canTabPermission("education_security", "security", "incidents", "approve"),
    canTabPermission("education_security_restricted", "restricted", "records", "view"),
    canTabPermission("education_security_restricted", "restricted", "records", "create"),
    canTabPermission("education_security_restricted", "restricted", "records", "edit"),
  ]);
  if (!canViewDashboard && !canViewVisitors && !canCreateVisitors && !canEditVisitors && !canApproveVisitors
    && !canCheckInOut && !canViewPickups && !canCreatePickupRecords && !canEditPickupRecords
    && !canViewIncidents && !canCreateIncidents && !canEditIncidents && !canApproveIncidents
    && !canViewRestricted && !canCreateRestricted && !canEditRestricted) {
    redirect("/dashboard?accessDenied=think-education.security");
  }

  const params = await searchParams;
  const { campuses } = await getAccessibleEducationCampuses(context.orgId, context.userId);
  const campusIds = campuses.map((campus) => campus.id);
  const requestedCampus = typeof params.campus === "string" ? params.campus : "";
  const campusId = campusIds.includes(requestedCampus) ? requestedCampus : "";
  const visitorSearch = typeof params.visitor_search === "string" ? params.visitor_search.trim().slice(0, 100) : "";
  const requestedPage = typeof params.page === "string" ? Number(params.page) : 1;
  const visitorPageSize = 50;
  const visitorPageIndex = Number.isInteger(requestedPage) && requestedPage > 0
    ? Math.min(requestedPage - 1, 9999)
    : 0;
  const branchIds = campusId ? [campusId] : campusIds;
  const campusNameById = new Map(campuses.map((campus) => [campus.id, campus.name]));
  const supabase = await createClient();
  const now = new Date();
  const today = now.toISOString().slice(0, 10);
  const todayStart = `${today}T00:00:00.000Z`;
  const tomorrow = new Date(`${today}T00:00:00.000Z`);
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
  const tomorrowStart = tomorrow.toISOString();
  const openIncidentStatuses = ["open", "under_review", "assigned", "in_progress", "escalated"];
  const canLoadVisitors = canViewVisitors || canEditVisitors || canApproveVisitors || canCheckInOut;
  const visitorVisitsResult = !canLoadVisitors || !branchIds.length
    ? Promise.resolve({ data: [], count: 0, error: null })
    : supabase.rpc("education_security_search_visits", {
      p_org_id: context.orgId,
      p_branch_ids: branchIds,
      p_search: visitorSearch || null,
      p_limit: visitorPageSize,
      p_offset: visitorPageIndex * visitorPageSize,
    });

  const [
    visitsResult,
    activeVisitsResult,
    pendingVisitsResult,
    pickupEventsResult,
    pickupAuthorizationsResult,
    pickupStudentsResult,
    incidentsResult,
    restrictedRecordsResult,
    restrictedCountResult,
    approvalSettingsResult,
    securityNotificationsResult,
    visitorsTodayCountResult,
    activeVisitsCountResult,
    pendingApprovalsCountResult,
    expectedVisitorsCountResult,
    overdueVisitsCountResult,
    pickupsTodayCountResult,
    openIncidentsCountResult,
  ] = await Promise.all([
    visitorVisitsResult,
    (canCheckInOut || canEditVisitors) && branchIds.length
      ? supabase.from("education_security_visits")
        .select("id, branch_id, visitor_id, visitor_category, visit_purpose, host_name, destination, expected_arrival_at, expected_departure_at, status, checked_in_at, checked_out_at, work_description, work_area, badge_token_hash, badge_returned")
        .eq("org_id", context.orgId)
        .in("branch_id", branchIds)
        .in("status", ["expected", "pending_approval", "approved", "checked_in"])
        .order("expected_arrival_at", { ascending: false })
        .limit(500)
      : Promise.resolve({ data: [], error: null }),
    canApproveVisitors && branchIds.length
      ? supabase.from("education_security_visits")
        .select("id, branch_id, visitor_id, visitor_category, visit_purpose, host_name, destination, expected_arrival_at, expected_departure_at, status, checked_in_at, checked_out_at, work_description, work_area, badge_token_hash, badge_returned")
        .eq("org_id", context.orgId)
        .in("branch_id", branchIds)
        .eq("status", "pending_approval")
        .order("expected_arrival_at", { ascending: true })
        .limit(100)
      : Promise.resolve({ data: [], error: null }),
    canViewPickups && branchIds.length
      ? supabase.from("education_security_pickup_events")
        .select("id, branch_id, student_id, pickup_person_name, verification_outcome, approval_status, occurred_at")
        .eq("org_id", context.orgId)
        .in("branch_id", branchIds)
        .order("occurred_at", { ascending: false })
        .limit(100)
      : Promise.resolve({ data: [], error: null }),
    (canCreatePickupRecords || canEditPickupRecords) && branchIds.length
      ? supabase.from("education_security_pickup_authorizations")
        .select("id, branch_id, student_id, guardian_relationship_id, authorized_person_name, relationship_to_student, status, valid_from, valid_until")
        .eq("org_id", context.orgId)
        .in("branch_id", branchIds)
        .order("created_at", { ascending: false })
        .limit(500)
      : Promise.resolve({ data: [], error: null }),
    (canViewPickups || canCreatePickupRecords || canEditPickupRecords) && canViewPickupStudents && branchIds.length
      ? supabase.from("education_students")
        .select("id, branch_id, student_number, first_name, last_name, other_names")
        .eq("org_id", context.orgId)
        .in("branch_id", branchIds)
        .order("last_name")
        .order("first_name")
        .limit(500)
      : Promise.resolve({ data: [], error: null }),
    canViewIncidents && branchIds.length
      ? supabase.from("education_security_incidents")
        .select("id, branch_id, incident_reference, category, severity, status, occurred_at, description, location, immediate_action, witness_information, assigned_investigator_id, resolution_summary, resolved_at, closed_at")
        .eq("org_id", context.orgId)
        .in("branch_id", branchIds)
        .order("occurred_at", { ascending: false })
        .limit(100)
      : Promise.resolve({ data: [], error: null }),
    (canViewRestricted || canEditRestricted) && branchIds.length
      ? supabase.from("education_security_restrictions")
        .select("id, branch_id, restriction_reference, person_name, identification_reference_masked, authorized_classification, effective_on, review_on, status, decision_note")
        .eq("org_id", context.orgId)
        .in("branch_id", branchIds)
        .order("review_on", { ascending: true })
        .limit(100)
      : Promise.resolve({ data: [], error: null }),
    canViewRestricted && branchIds.length
      ? supabase.from("education_security_restrictions")
        .select("id", { count: "exact", head: true })
        .eq("org_id", context.orgId)
        .in("branch_id", branchIds)
        .eq("status", "active")
        .lte("effective_on", today)
        .gte("review_on", today)
      : Promise.resolve({ count: 0, error: null }),
    (canViewDashboard || canEditVisitors) && branchIds.length
      ? supabase.from("education_security_settings")
        .select("branch_id, visitor_category, destination, approval_required, updated_at")
        .eq("org_id", context.orgId)
        .in("branch_id", branchIds)
        .order("visitor_category")
        .order("destination")
        .limit(500)
      : Promise.resolve({ data: [], error: null }),
    (canViewDashboard || canViewVisitors || canEditVisitors || canViewPickups || canViewIncidents || canViewRestricted) && branchIds.length
      ? supabase.from("education_security_notifications")
        .select("id, branch_id, notification_type, title, created_at")
        .eq("org_id", context.orgId)
        .in("branch_id", branchIds)
        .order("created_at", { ascending: false })
        .limit(25)
      : Promise.resolve({ data: [], error: null }),
    canViewVisitors && branchIds.length
      ? supabase.from("education_security_visits")
        .select("id", { count: "exact", head: true })
        .eq("org_id", context.orgId).in("branch_id", branchIds)
        .not("checked_in_at", "is", null)
        .gte("checked_in_at", todayStart).lt("checked_in_at", tomorrowStart)
      : Promise.resolve({ count: 0, error: null }),
    canViewVisitors && branchIds.length
      ? supabase.from("education_security_visits")
        .select("id", { count: "exact", head: true })
        .eq("org_id", context.orgId).in("branch_id", branchIds).eq("status", "checked_in")
      : Promise.resolve({ count: 0, error: null }),
    canViewVisitors && branchIds.length
      ? supabase.from("education_security_visits")
        .select("id", { count: "exact", head: true })
        .eq("org_id", context.orgId).in("branch_id", branchIds).eq("status", "pending_approval")
      : Promise.resolve({ count: 0, error: null }),
    canViewVisitors && branchIds.length
      ? supabase.from("education_security_visits")
        .select("id", { count: "exact", head: true })
        .eq("org_id", context.orgId).in("branch_id", branchIds)
        .in("status", ["expected", "approved"])
        .gte("expected_arrival_at", todayStart).lt("expected_arrival_at", tomorrowStart)
      : Promise.resolve({ count: 0, error: null }),
    canViewVisitors && branchIds.length
      ? supabase.from("education_security_visits")
        .select("id", { count: "exact", head: true })
        .eq("org_id", context.orgId).in("branch_id", branchIds).eq("status", "checked_in")
        .lt("expected_departure_at", now.toISOString())
      : Promise.resolve({ count: 0, error: null }),
    canViewPickups && branchIds.length
      ? supabase.from("education_security_pickup_events")
        .select("id", { count: "exact", head: true })
        .eq("org_id", context.orgId).in("branch_id", branchIds)
        .gte("occurred_at", todayStart).lt("occurred_at", tomorrowStart)
      : Promise.resolve({ count: 0, error: null }),
    canViewIncidents && branchIds.length
      ? supabase.from("education_security_incidents")
        .select("id", { count: "exact", head: true })
        .eq("org_id", context.orgId).in("branch_id", branchIds)
        .in("status", openIncidentStatuses)
      : Promise.resolve({ count: 0, error: null }),
  ]);

  if (visitsResult.error) throw new Error(`Could not load campus visitor records: ${visitsResult.error.message}`);
  if (activeVisitsResult.error) throw new Error(`Could not load active visitor check-ins: ${activeVisitsResult.error.message}`);
  if (pendingVisitsResult.error) throw new Error(`Could not load pending visitor approvals: ${pendingVisitsResult.error.message}`);
  if (pickupEventsResult.error) throw new Error(`Could not load student pickup records: ${pickupEventsResult.error.message}`);
  if (pickupAuthorizationsResult.error) throw new Error(`Could not load pickup authorizations: ${pickupAuthorizationsResult.error.message}`);
  if (pickupStudentsResult.error) throw new Error(`Could not load students for pickup workflows: ${pickupStudentsResult.error.message}`);
  if (incidentsResult.error) throw new Error(`Could not load security incidents: ${incidentsResult.error.message}`);
  if (restrictedRecordsResult.error) throw new Error(`Could not load restricted-access records: ${restrictedRecordsResult.error.message}`);
  if (restrictedCountResult.error) throw new Error(`Could not count current restricted-access records: ${restrictedCountResult.error.message}`);
  if (approvalSettingsResult.error) throw new Error(`Could not load visitor approval settings: ${approvalSettingsResult.error.message}`);
  if (securityNotificationsResult.error) throw new Error(`Could not load School Security notifications: ${securityNotificationsResult.error.message}`);
  const [supplierLinksResult, supplierOptionsResult] = await Promise.all([
    visitsResult.data?.length
      ? supabase.from("education_security_visits")
        .select("id, supplier_id")
        .eq("org_id", context.orgId)
        .in("id", visitsResult.data.map((visit) => visit.id))
      : Promise.resolve({ data: [], error: null }),
    (canViewVisitors || canEditVisitors) && branchIds.length
      ? supabase.rpc("education_security_list_suppliers", {
        p_org_id: context.orgId,
        p_branch_ids: branchIds,
      })
      : Promise.resolve({ data: [], error: null }),
  ]);
  if (supplierLinksResult.error) throw new Error(`Could not load contractor supplier links: ${supplierLinksResult.error.message}`);
  if (supplierOptionsResult.error) throw new Error(`Could not load suppliers for contractor visits: ${supplierOptionsResult.error.message}`);
  const supplierByVisitId = new Map((supplierLinksResult.data ?? []).map((link) => [link.id, link.supplier_id]));
  const supplierById = new Map((supplierOptionsResult.data ?? []).map((supplier) => [supplier.id, supplier]));
  if (visitorsTodayCountResult.error) throw new Error(`Could not count today's visitors: ${visitorsTodayCountResult.error.message}`);
  if (activeVisitsCountResult.error) throw new Error(`Could not count active visitor check-ins: ${activeVisitsCountResult.error.message}`);
  if (pendingApprovalsCountResult.error) throw new Error(`Could not count pending visitor approvals: ${pendingApprovalsCountResult.error.message}`);
  if (expectedVisitorsCountResult.error) throw new Error(`Could not count expected visitors: ${expectedVisitorsCountResult.error.message}`);
  if (overdueVisitsCountResult.error) throw new Error(`Could not count overdue visitor check-outs: ${overdueVisitsCountResult.error.message}`);
  if (pickupsTodayCountResult.error) throw new Error(`Could not count today's student pickups: ${pickupsTodayCountResult.error.message}`);
  if (openIncidentsCountResult.error) throw new Error(`Could not count open security incidents: ${openIncidentsCountResult.error.message}`);

  const visits = visitsResult.data ?? [];
  const activeVisits = activeVisitsResult.data ?? [];
  const pendingVisits = pendingVisitsResult.data ?? [];
  const pickupAuthorizations = pickupAuthorizationsResult.data ?? [];
  const pickupStudents = pickupStudentsResult.data ?? [];
  const pickupStudentIds = pickupStudents.map((student) => student.id);
  const guardianRelationshipsResult = (canCreatePickupRecords || canEditPickupRecords)
    && canViewGuardianRelationships && pickupStudentIds.length
    ? await supabase.from("education_student_guardians")
      .select("id, branch_id, student_id, guardian_id, relationship")
      .eq("org_id", context.orgId)
      .in("branch_id", branchIds)
      .in("student_id", pickupStudentIds)
      .eq("status", "verified")
      .order("created_at", { ascending: false })
      .limit(1000)
    : { data: [], error: null };
  if (guardianRelationshipsResult.error) {
    throw new Error(`Could not load verified guardian relationships for pickup authorization: ${guardianRelationshipsResult.error.message}`);
  }
  const guardianRelationships = guardianRelationshipsResult.data ?? [];
  const guardianIds = [...new Set(guardianRelationships.map((relationship) => relationship.guardian_id))];
  const guardianProfilesResult = guardianIds.length
    ? await supabase.from("education_guardians")
      .select("id, first_name, last_name")
      .eq("org_id", context.orgId)
      .in("id", guardianIds)
      .eq("status", "active")
    : { data: [], error: null };
  if (guardianProfilesResult.error) {
    throw new Error(`Could not load guardian profiles for pickup authorization: ${guardianProfilesResult.error.message}`);
  }
  const guardianProfileById = new Map((guardianProfilesResult.data ?? []).map((guardian) => [guardian.id, guardian]));
  const visitorIds = [...new Set([...visits, ...activeVisits, ...pendingVisits].map((visit) => visit.visitor_id))];
  const { data: visitors, error: visitorsError } = visitorIds.length
    ? await supabase.from("education_security_visitors")
      .select("id, visitor_reference, first_name, last_name")
      .eq("org_id", context.orgId)
      .in("id", visitorIds)
    : { data: [], error: null };
  if (visitorsError) throw new Error(`Could not load visitor names: ${visitorsError.message}`);

  const visitorById = new Map((visitors ?? []).map((visitor) => [visitor.id, visitor]));
  for (const visit of visits) {
    if (!visitorById.has(visit.visitor_id)) {
      visitorById.set(visit.visitor_id, {
        id: visit.visitor_id,
        visitor_reference: visit.visitor_reference,
        first_name: visit.visitor_first_name,
        last_name: visit.visitor_last_name,
      });
    }
  }
  const activeMusterVisits = activeVisits.filter((visit) => visit.status === "checked_in");
  const musterEventsResult = (canViewVisitors || canCheckInOut) && activeMusterVisits.length
    ? await supabase.from("education_security_muster_events")
      .select("id, visit_id, muster_status, muster_location, notes, recorded_at")
      .eq("org_id", context.orgId)
      .in("visit_id", activeMusterVisits.map((visit) => visit.id))
      .order("recorded_at", { ascending: false })
      .limit(1000)
    : { data: [], error: null };
  if (musterEventsResult.error) {
    throw new Error(`Could not load visitor muster accountability records: ${musterEventsResult.error.message}`);
  }
  const latestMusterByVisitId = new Map<string, NonNullable<typeof musterEventsResult.data>[number]>();
  for (const event of musterEventsResult.data ?? []) {
    if (!latestMusterByVisitId.has(event.visit_id)) latestMusterByVisitId.set(event.visit_id, event);
  }
  const visitIdBatches = Array.from(
    { length: Math.ceil(visits.length / 100) },
    (_, index) => visits.slice(index * 100, (index + 1) * 100).map((visit) => visit.id),
  );
  const visitActivityBatches = canViewVisitors
    ? await Promise.all(visitIdBatches.map(async (visitIds) => Promise.all([
      supabase.from("education_security_visit_events")
        .select("id, visit_id, event_type, previous_status, new_status, occurred_at")
        .eq("org_id", context.orgId)
        .in("visit_id", visitIds)
        .order("occurred_at", { ascending: false })
        .limit(1000),
      supabase.from("education_security_visit_approvals")
        .select("id, visit_id, comments")
        .eq("org_id", context.orgId)
        .in("visit_id", visitIds)
        .order("decided_at", { ascending: false })
        .limit(1000),
    ])))
    : [];
  for (const [eventsResult, approvalsResult] of visitActivityBatches) {
    if (eventsResult.error) throw new Error(`Could not load visitor event history: ${eventsResult.error.message}`);
    if (approvalsResult.error) throw new Error(`Could not load visitor approval notes: ${approvalsResult.error.message}`);
  }
  const visitEvents = visitActivityBatches.flatMap(([eventsResult]) => eventsResult.data ?? []);
  const visitApprovals = visitActivityBatches.flatMap(([, approvalsResult]) => approvalsResult.data ?? []);
  const approvalCommentByVisitId = new Map(
    visitApprovals.map((approval) => [approval.visit_id, approval.comments]),
  );
  const visitHistoryById = new Map<string, typeof visitEvents>();
  for (const event of visitEvents) {
    const history = visitHistoryById.get(event.visit_id) ?? [];
    history.push(event);
    visitHistoryById.set(event.visit_id, history);
  }
  const pickups = pickupEventsResult.data ?? [];
  const studentById = new Map(pickupStudents.map((student) => [student.id, student]));
  const incidents = incidentsResult.data ?? [];
  const incidentHistoryResult = canViewIncidents && incidents.length
    ? await supabase.from("education_security_incident_history")
      .select("id, incident_id, event_type, previous_status, new_status, note, occurred_at")
      .eq("org_id", context.orgId)
      .in("incident_id", incidents.map((incident) => incident.id))
      .order("occurred_at", { ascending: false })
      .limit(1000)
    : { data: [], error: null };
  if (incidentHistoryResult.error) {
    throw new Error(`Could not load incident investigation history: ${incidentHistoryResult.error.message}`);
  }
  const incidentHistoryById = new Map<
    string,
    Array<NonNullable<typeof incidentHistoryResult.data>[number]>
  >();
  for (const historyEntry of incidentHistoryResult.data ?? []) {
    const history = incidentHistoryById.get(historyEntry.incident_id) ?? [];
    history.push(historyEntry);
    incidentHistoryById.set(historyEntry.incident_id, history);
  }
  const restrictedRecords = restrictedRecordsResult.data ?? [];
  const restrictionHistoryResult = (canViewRestricted || canEditRestricted) && restrictedRecords.length
    ? await supabase.from("education_security_restriction_history")
      .select("id, restriction_id, event_type, note, occurred_at")
      .eq("org_id", context.orgId)
      .in("restriction_id", restrictedRecords.map((record) => record.id))
      .order("occurred_at", { ascending: false })
      .limit(1000)
    : { data: [], error: null };
  if (restrictionHistoryResult.error) {
    throw new Error(`Could not load restricted-access history: ${restrictionHistoryResult.error.message}`);
  }
  const restrictionHistoryById = new Map<
    string,
    Array<NonNullable<typeof restrictionHistoryResult.data>[number]>
  >();
  for (const historyEntry of restrictionHistoryResult.data ?? []) {
    const history = restrictionHistoryById.get(historyEntry.restriction_id) ?? [];
    history.push(historyEntry);
    restrictionHistoryById.set(historyEntry.restriction_id, history);
  }
  const pageError = typeof params.error === "string" ? params.error : "";
  const pageUpdated = typeof params.updated === "string" ? params.updated : "";
  const pageCreated = typeof params.created === "string" ? params.created : "";
  const pickupOutcome = typeof params.pickup === "string" ? params.pickup : "";
  const pickupVerificationIdempotencyKey = randomUUID();
  let visitorPageTotalCount = visits[0]?.total_count ?? 0;
  if (!visits.length && visitorPageIndex > 0 && canLoadVisitors && branchIds.length) {
    const firstPageCountResult = await supabase.rpc("education_security_search_visits", {
      p_org_id: context.orgId,
      p_branch_ids: branchIds,
      p_search: visitorSearch || null,
      p_limit: 1,
      p_offset: 0,
    });
    if (firstPageCountResult.error) {
      throw new Error(`Could not count visitor history results: ${firstPageCountResult.error.message}`);
    }
    visitorPageTotalCount = firstPageCountResult.data?.[0]?.total_count ?? 0;
  }
  const visitorPageCount = Math.ceil(visitorPageTotalCount / visitorPageSize);
  const visitorPageHref = (page: number) => {
    const query = new URLSearchParams();
    if (campusId) query.set("campus", campusId);
    if (visitorSearch) query.set("visitor_search", visitorSearch);
    query.set("page", String(page));
    return `${getProductAppPath("think-education", "/security")}?${query.toString()}#visitors`;
  };
  const securityExportHref = (report: "visits" | "incidents" | "pickups") => {
    const query = new URLSearchParams({ report });
    if (campusId) query.set("campus", campusId);
    if (report === "visits" && visitorSearch) query.set("visitor_search", visitorSearch);
    return `${getProductAppPath("think-education", "/security/export")}?${query.toString()}`;
  };
  const securityNotificationHref = (type: "visitor" | "pickup" | "incident" | "restricted" | "muster") => {
    const section = type === "visitor" ? "visitors"
      : type === "pickup" ? "pickups"
        : type === "incident" ? "incidents"
          : type === "restricted" ? "restricted"
            : "muster";
    return `#${section}`;
  };

  return <main className="mx-auto max-w-[1500px] space-y-5 p-4 md:p-6">
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <Link href={getProductAppPath("think-education", "/dashboard")} className="inline-flex items-center gap-1 text-sm font-medium text-blue-700 hover:text-blue-900">
          <ArrowLeft className="h-4 w-4" /> Education dashboard
        </Link>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-950 dark:text-white">School Security</h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">Campus visitor activity, student pickup verification, and security incidents.</p>
      </div>
      <form method="get" action={getProductAppPath("think-education", "/security")} className="flex flex-wrap items-end gap-2">
        <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Campus
          <select name="campus" defaultValue={campusId} className="mt-1 block min-w-48 rounded-lg border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900">
            <option value="">All accessible campuses</option>
            {campuses.map((campus) => <option key={campus.id} value={campus.id}>{campus.name}</option>)}
          </select>
        </label>
        <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Search visitor history
          <input name="visitor_search" maxLength={100} defaultValue={visitorSearch} placeholder="Name, reference, purpose, host" className="mt-1 block w-64 rounded-lg border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900" />
        </label>
        <input type="hidden" name="page" value="1" />
        <button type="submit" className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800">Apply</button>
      </form>
    </header>

    {pageError && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200">
      {pageError === "invalid" ? "Check the form fields and try again."
        : pageError === "permission" ? "You do not have permission for that campus or action."
          : pageError === "notfound" ? "That security record could not be found."
            : "The security update could not be saved."}
    </p>}
    {pageUpdated && <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
      {pageUpdated === "approval" ? "Visitor request reviewed."
        : pageUpdated === "checkin" ? "Visitor checked in."
          : pageUpdated === "checkout" ? "Visitor checked out."
            : pageUpdated === "cancelled" ? "Visitor visit cancelled."
            : pageUpdated === "pickup-revoked" ? "Pickup authorization revoked."
              : pageUpdated === "incident" ? "Incident investigation updated."
              : pageUpdated === "restriction" ? "Restricted-access record updated."
                : pageUpdated === "approval-setting" ? "Visitor approval setting saved."
                  : pageUpdated === "muster" ? "Visitor muster status recorded."
                          : pageUpdated === "contractor-supplier" ? "Contractor supplier link saved."
            : "Security record updated."}
    </p>}
    {pageCreated && <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
      {pageCreated === "1" ? "Visitor registered. Approval may be required before check-in."
        : pageCreated === "pickup-auth" ? "Pickup authorization created."
          : pageCreated === "incident" ? "Security incident reported."
          : pageCreated === "restriction" ? "Restricted-access record created."
            : "Security record created."}
    </p>}
    {["authorized", "denied", "emergency_exception"].includes(pickupOutcome) && <p role="status" className={`rounded-lg border p-3 text-sm ${
      pickupOutcome === "authorized"
        ? "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200"
        : pickupOutcome === "denied"
          ? "border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200"
          : "border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200"
    }`}>
      {pickupOutcome === "authorized" ? "Pickup authorized. Identity verification was recorded."
        : pickupOutcome === "denied" ? "Pickup denied. Do not release the student; follow school safeguarding procedures."
          : "Emergency pickup exception approved and recorded."}
    </p>}

    {canViewDashboard && <section id="dashboard" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <Metric icon={<Users className="h-5 w-5" />} label="Visitors today" value={(visitorsTodayCountResult.count ?? 0).toLocaleString()} />
      <Metric icon={<Users className="h-5 w-5" />} label="Currently on campus" value={(activeVisitsCountResult.count ?? 0).toLocaleString()} />
      <Metric icon={<Users className="h-5 w-5" />} label="Expected visitors" value={(expectedVisitorsCountResult.count ?? 0).toLocaleString()} />
      <Metric icon={<ShieldCheck className="h-5 w-5" />} label="Pending approvals" value={(pendingApprovalsCountResult.count ?? 0).toLocaleString()} />
      <Metric icon={<ShieldAlert className="h-5 w-5" />} label="Overdue check-outs" value={(overdueVisitsCountResult.count ?? 0).toLocaleString()} />
      <Metric icon={<Users className="h-5 w-5" />} label="Student pickups today" value={(pickupsTodayCountResult.count ?? 0).toLocaleString()} />
      <Metric icon={<ShieldAlert className="h-5 w-5" />} label="Open security incidents" value={(openIncidentsCountResult.count ?? 0).toLocaleString()} />
      {canViewRestricted && <Metric icon={<ShieldAlert className="h-5 w-5" />} label="Active access restrictions" value={(restrictedCountResult.count ?? 0).toLocaleString()} />}
    </section>}

    {(canViewDashboard || canViewVisitors || canEditVisitors || canViewPickups || canViewIncidents || canViewRestricted) && <section id="security-notifications" className="rounded-xl border border-blue-200 bg-blue-50 p-4 dark:border-blue-900 dark:bg-blue-950/30">
      <h2 className="font-semibold text-blue-950 dark:text-blue-100">Recent in-app security notifications</h2>
      <p className="mt-1 text-sm text-blue-900 dark:text-blue-200">Alerts are campus-scoped and shown only to users with the corresponding security permissions.</p>
      {securityNotificationsResult.data?.length ? <ul className="mt-3 divide-y divide-blue-100 dark:divide-blue-900">
        {securityNotificationsResult.data.map((notification) => <li key={notification.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
          <div>
            <p className="text-sm font-medium text-slate-900 dark:text-white">{notification.title}</p>
            <p className="text-xs text-slate-600 dark:text-slate-400">{campusNameById.get(notification.branch_id) ?? "Campus"} · {new Date(notification.created_at).toLocaleString()}</p>
          </div>
          <Link href={securityNotificationHref(notification.notification_type)} className="text-xs font-semibold text-blue-700 underline dark:text-blue-300">Open register</Link>
        </li>)}
      </ul> : <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">No recent security notifications.</p>}
    </section>}

    {(canViewDashboard || canEditVisitors) && <section id="settings" className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
      <h2 className="font-semibold text-slate-950 dark:text-white">Visitor approval settings</h2>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">A destination-specific rule takes precedence over the category-wide (*) rule.</p>
      {canEditVisitors && campuses.length > 0 && <form action={saveEducationSecurityApprovalSetting} className="mt-4 grid gap-3 rounded-lg border border-slate-200 p-3 sm:grid-cols-2 lg:grid-cols-4 dark:border-slate-800">
        <h3 className="font-semibold sm:col-span-2 lg:col-span-4">Add or replace a rule</h3>
        <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Campus
          <select name="branch_id" required defaultValue={campusId || undefined} className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-950">
            <option value="" disabled>Select a campus</option>
            {campuses.map((campus) => <option key={campus.id} value={campus.id}>{campus.name}</option>)}
          </select>
        </label>
        <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Visitor category
          <select name="visitor_category" required defaultValue="general" className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-950">
            {SECURITY_VISITOR_CATEGORIES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Destination (* for all)
          <input name="destination" maxLength={200} defaultValue="*" className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-950" />
        </label>
        <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Require approval?
          <select name="approval_required" required defaultValue="true" className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-950">
            <option value="true">Yes</option>
            <option value="false">No</option>
          </select>
        </label>
        <button className="w-fit rounded-lg bg-slate-800 px-4 py-2 text-sm font-semibold text-white dark:bg-slate-100 dark:text-slate-900">Save rule</button>
      </form>}
      {approvalSettingsResult.data?.length ? <div className="mt-4 grid gap-2 md:grid-cols-2">
        {approvalSettingsResult.data.map((setting) => <article key={`${setting.branch_id}:${setting.visitor_category}:${setting.destination}`} className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
          {canEditVisitors ? <form action={saveEducationSecurityApprovalSetting} className="grid gap-2 sm:grid-cols-2">
            <input type="hidden" name="branch_id" value={setting.branch_id} />
            <input type="hidden" name="visitor_category" value={setting.visitor_category} />
            <label className="text-xs font-medium text-slate-600 dark:text-slate-400">Category · {setting.visitor_category.replaceAll("_", " ")}
              <input name="destination" required maxLength={200} readOnly defaultValue={setting.destination} className="mt-1 block w-full rounded-lg border border-slate-300 bg-slate-100 px-2 py-1.5 dark:border-slate-700 dark:bg-slate-900" />
            </label>
            <label className="text-xs font-medium text-slate-600 dark:text-slate-400">Approval required?
              <select name="approval_required" defaultValue={setting.approval_required ? "true" : "false"} className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 dark:border-slate-700 dark:bg-slate-950">
                <option value="true">Yes</option>
                <option value="false">No</option>
              </select>
            </label>
            <p className="text-xs text-slate-500">{campusNameById.get(setting.branch_id) ?? "Campus"} · Updated {new Date(setting.updated_at).toLocaleString()}</p>
            <button className="w-fit rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold dark:border-slate-700">Save changes</button>
          </form> : <p className="text-sm text-slate-700 dark:text-slate-300">
            {campusNameById.get(setting.branch_id) ?? "Campus"} · {setting.visitor_category.replaceAll("_", " ")} · {setting.destination} · approval {setting.approval_required ? "required" : "not required"}
          </p>}
        </article>)}
      </div> : <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">No explicit approval rules are configured; visitor registration uses the default no-approval behavior.</p>}
    </section>}

    {canCreateVisitors && campuses.length > 0 && <section id="visitor-registration" className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
      <h2 className="font-semibold text-slate-950 dark:text-white">Register a visitor</h2>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">Identification references must be masked. Campus approval settings determine whether this request needs review.</p>
      <form action={registerEducationSecurityVisit} className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Campus
          <select name="branch_id" required defaultValue={campusId || undefined} className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900">
            <option value="" disabled>Select a campus</option>
            {campuses.map((campus) => <option key={campus.id} value={campus.id}>{campus.name}</option>)}
          </select>
        </label>
        <label className="text-sm font-medium text-slate-700 dark:text-slate-300">First name
          <input name="first_name" required maxLength={100} className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900" />
        </label>
        <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Last name
          <input name="last_name" required maxLength={100} className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900" />
        </label>
        <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Visitor type
          <select name="visitor_category" required defaultValue="general" className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900">
            <option value="parent_guardian">Parent / guardian</option>
            <option value="supplier">Supplier</option>
            <option value="contractor">Contractor</option>
            <option value="government_official">Government official</option>
            <option value="inspector">Inspector</option>
            <option value="alumni">Alumni</option>
            <option value="job_applicant">Job applicant</option>
            <option value="general">General</option>
            <option value="other">Other</option>
          </select>
        </label>
        <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Phone
          <input name="phone" type="tel" maxLength={40} className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900" />
        </label>
        <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Email
          <input name="email" type="email" maxLength={254} className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900" />
        </label>
        <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Organization
          <input name="organization_name" maxLength={200} className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900" />
        </label>
        <label className="text-sm font-medium text-slate-700 dark:text-slate-300">ID type
          <input name="identification_type" maxLength={60} className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900" />
        </label>
        <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Masked ID reference
          <input name="identification_reference_masked" maxLength={40} placeholder="For example, XXXX 1234" className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900" />
        </label>
        <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Visit purpose
          <input name="visit_purpose" required maxLength={1000} className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900" />
        </label>
        <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Host
          <input name="host_name" maxLength={200} className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900" />
        </label>
        <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Department
          <input name="department" maxLength={120} className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900" />
        </label>
        <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Destination
          <input name="destination" maxLength={200} className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900" />
        </label>
        <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Expected arrival
          <input name="expected_arrival_at" type="datetime-local" required className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900" />
        </label>
        <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Expected departure
          <input name="expected_departure_at" type="datetime-local" className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900" />
        </label>
        <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Contractor company
          <input name="contractor_company" maxLength={200} className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900" />
        </label>
        <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Work description (required for contractors)
          <input name="work_description" maxLength={1000} className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900" />
        </label>
        <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Work area
          <input name="work_area" maxLength={200} className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900" />
        </label>
        <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Equipment notes
          <input name="equipment_notes" maxLength={1000} className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900" />
        </label>
        <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Work permit reference
          <input name="work_permit_reference" maxLength={120} className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900" />
        </label>
        <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300 sm:col-span-2">
          <input name="safety_induction_confirmed" type="checkbox" className="rounded border-slate-300" />
          Contractor safety induction confirmed
        </label>
        <div className="sm:col-span-2 lg:col-span-3">
          <button type="submit" className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800">Register visitor</button>
        </div>
      </form>
    </section>}

    {(canViewVisitors || canEditVisitors || canCheckInOut) && <section id="visitors" className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      <div className="border-b border-slate-200 p-4 dark:border-slate-800">
        <h2 className="font-semibold text-slate-950 dark:text-white">Visitor logbook</h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">Searchable, campus-scoped visit history. Live check-in and check-out controls are listed separately.</p>
        <p className="mt-1 text-xs text-slate-500">
          {visitorPageTotalCount
            ? `Showing ${visitorPageIndex * visitorPageSize + 1}–${Math.min((visitorPageIndex + 1) * visitorPageSize, visitorPageTotalCount)} of ${visitorPageTotalCount.toLocaleString()} matching visits`
            : "No matching visitor records."}
        </p>
      </div>
      {visits.length ? <div className="divide-y divide-slate-100 dark:divide-slate-800">
        {visits.map((visit) => {
          const visitor = visitorById.get(visit.visitor_id);
          const history = visitHistoryById.get(visit.id) ?? [];
          return <article key={visit.id} className="flex flex-wrap items-start justify-between gap-3 p-4">
            <div>
              <p className="font-medium text-slate-950 dark:text-white">{visitor ? `${visitor.first_name} ${visitor.last_name}` : "Visitor"} <span className="text-xs text-slate-500">{visitor?.visitor_reference ?? ""}</span></p>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{visit.visit_purpose} · {campusNameById.get(visit.branch_id) ?? "Campus"} · {visit.destination ?? "Destination not set"}</p>
              <p className="mt-1 text-xs text-slate-500">Host: {visit.host_name ?? "Not specified"} · Expected {new Date(visit.expected_arrival_at).toLocaleString()}</p>
              {canViewVisitors && <details className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                <summary className="cursor-pointer font-medium">Visit history ({history.length} events)</summary>
                {history.length
                  ? <ol className="mt-2 space-y-2 border-l border-slate-200 pl-4 dark:border-slate-700">
                    {history.map((event) => <li key={event.id}>
                      <p className="font-medium capitalize text-slate-800 dark:text-slate-200">{event.event_type.replaceAll("_", " ")}</p>
                      <p className="text-xs">{new Date(event.occurred_at).toLocaleString()}
                        {event.previous_status && event.new_status
                          ? ` · ${event.previous_status.replaceAll("_", " ")} to ${event.new_status.replaceAll("_", " ")}`
                          : ""}
                      </p>
                      {(event.event_type === "approved" || event.event_type === "rejected")
                        && approvalCommentByVisitId.get(visit.id)
                        && <p className="mt-1 text-xs">Review note: {approvalCommentByVisitId.get(visit.id)}</p>}
                    </li>)}
                  </ol>
                  : <p className="mt-2 text-xs">No visitor events are recorded for this visit.</p>}
              </details>}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium capitalize text-slate-700 dark:bg-slate-800 dark:text-slate-200">{visit.status.replaceAll("_", " ")}</span>
            </div>
          </article>;
        })}
      </div> : <EmptyState text="No visitor records are available for this campus filter." />}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 p-4 dark:border-slate-800">
        <p className="text-xs text-slate-500">{visitorPageCount ? `Page ${visitorPageIndex + 1} of ${visitorPageCount}` : "No pages"}</p>
        <div className="flex gap-2">
          {visitorPageIndex > 0 && <Link href={visitorPageHref(visitorPageIndex)} className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold dark:border-slate-700">Previous</Link>}
          {visitorPageIndex + 1 < visitorPageCount && <Link href={visitorPageHref(visitorPageIndex + 2)} className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold dark:border-slate-700">Next</Link>}
        </div>
      </div>
    </section>}

    {(canCheckInOut || canEditVisitors) && <section id="active-visitors" className="overflow-hidden rounded-xl border border-emerald-200 bg-emerald-50 dark:border-emerald-900 dark:bg-emerald-950/30">
      <div className="border-b border-emerald-200 p-4 dark:border-emerald-900">
        <h2 className="font-semibold text-emerald-950 dark:text-emerald-100">Live visitor check-in/out</h2>
        <p className="mt-1 text-sm text-emerald-900 dark:text-emerald-200">Current and expected visits are separate from paged history so check-in controls remain available.</p>
      </div>
      {activeVisits.length ? <div className="divide-y divide-emerald-100 dark:divide-emerald-900">
        {activeVisits.map((visit) => {
          const visitor = visitorById.get(visit.visitor_id);
          return <article key={visit.id} className="flex flex-wrap items-start justify-between gap-3 p-4">
            <div>
              <p className="font-medium text-slate-950 dark:text-white">{visitor ? `${visitor.first_name} ${visitor.last_name}` : "Visitor"} <span className="text-xs text-slate-500">{visitor?.visitor_reference ?? ""}</span></p>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{visit.visit_purpose} · {campusNameById.get(visit.branch_id) ?? "Campus"} · {visit.destination ?? "Destination not set"}</p>
              <p className="mt-1 text-xs text-slate-500">Expected {new Date(visit.expected_arrival_at).toLocaleString()}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-white px-2.5 py-1 text-xs font-medium capitalize text-slate-700 dark:bg-slate-900 dark:text-slate-200">{visit.status.replaceAll("_", " ")}</span>
              {canCheckInOut && (visit.status === "expected" || visit.status === "approved") && <form action={checkInEducationSecurityVisit}>
                <input type="hidden" name="visit_id" value={visit.id} />
                <button type="submit" className="rounded-lg border border-emerald-300 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-50 dark:border-emerald-800 dark:text-emerald-200 dark:hover:bg-emerald-950">Check in</button>
              </form>}
              {canCheckInOut && visit.status === "checked_in" && <form action={checkOutEducationSecurityVisit} className="flex flex-wrap items-end gap-2">
                <input type="hidden" name="visit_id" value={visit.id} />
                <label className="text-xs text-slate-600 dark:text-slate-400">Exit location
                  <input name="exit_location" maxLength={200} className="mt-1 block w-36 rounded-lg border border-slate-300 bg-white px-2 py-1.5 dark:border-slate-700 dark:bg-slate-900" />
                </label>
                <label className="text-xs text-slate-600 dark:text-slate-400">Checkout note
                  <input name="checkout_explanation" maxLength={1000} className="mt-1 block w-36 rounded-lg border border-slate-300 bg-white px-2 py-1.5 dark:border-slate-700 dark:bg-slate-900" />
                </label>
                <button type="submit" className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800">Check out</button>
              </form>}
              {canCheckInOut && visit.status === "checked_in" && <SecurityVisitorBadgeControls
                visitId={visit.id}
                visitorName={visitor ? `${visitor.first_name} ${visitor.last_name}` : "Visitor"}
                visitorReference={visitor?.visitor_reference ?? ""}
                visitPurpose={visit.visit_purpose}
                hasActiveBadge={Boolean(visit.badge_token_hash) && visit.badge_returned !== true}
              />}
              {canEditVisitors && ["expected", "pending_approval", "approved"].includes(visit.status) && <form action={cancelEducationSecurityVisit} className="flex flex-wrap items-end gap-2">
                <input type="hidden" name="visit_id" value={visit.id} />
                <label className="text-xs text-slate-600 dark:text-slate-400">Cancellation reason
                  <input name="cancellation_reason" required minLength={3} maxLength={1000} className="mt-1 block w-44 rounded-lg border border-slate-300 bg-white px-2 py-1.5 dark:border-slate-700 dark:bg-slate-900" />
                </label>
                <button type="submit" className="rounded-lg border border-rose-300 px-3 py-1.5 text-xs font-semibold text-rose-800 hover:bg-rose-50 dark:border-rose-800 dark:text-rose-200 dark:hover:bg-rose-950">Cancel visit</button>
              </form>}
            </div>
          </article>;
        })}
      </div> : <EmptyState text="There are no current or expected visits in the live check-in queue." />}
    </section>}

    {canApproveVisitors && <section id="approvals" className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      <div className="border-b border-slate-200 p-4 dark:border-slate-800">
        <h2 className="font-semibold text-slate-950 dark:text-white">Visitor approvals</h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">Pending campus visit requests requiring an authorized decision.</p>
      </div>
      {pendingVisits.length
        ? pendingVisits.map((visit) => {
          const visitor = visitorById.get(visit.visitor_id);
          return <article key={visit.id} className="border-b border-slate-100 p-4 last:border-0 dark:border-slate-800">
            <p className="font-medium text-slate-950 dark:text-white">{visitor ? `${visitor.first_name} ${visitor.last_name}` : "Visitor"}</p>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{visit.visit_purpose} · {campusNameById.get(visit.branch_id) ?? "Campus"}</p>
            <form action={reviewEducationSecurityVisit} className="mt-3 flex flex-wrap items-end gap-2">
              <input type="hidden" name="visit_id" value={visit.id} />
              <label className="text-xs text-slate-600 dark:text-slate-400">Review note
                <input name="comments" maxLength={2000} className="mt-1 block w-64 rounded-lg border border-slate-300 bg-white px-2 py-1.5 dark:border-slate-700 dark:bg-slate-900" />
              </label>
              <button type="submit" name="decision" value="approved" className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800">Approve</button>
              <button type="submit" name="decision" value="rejected" className="rounded-lg border border-rose-300 px-3 py-1.5 text-xs font-semibold text-rose-800 hover:bg-rose-50 dark:border-rose-800 dark:text-rose-200 dark:hover:bg-rose-950">Reject</button>
            </form>
          </article>;
        })
        : <EmptyState text="There are no pending visitor approvals in this campus scope." />}
    </section>}

    {(canViewVisitors || canEditVisitors) && <section id="contractors" className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      <div className="border-b border-slate-200 p-4 dark:border-slate-800">
        <h2 className="font-semibold text-slate-950 dark:text-white">Contractor and supplier visits</h2>
      </div>
      {visits.filter((visit) => visit.visitor_category === "contractor" || visit.visitor_category === "supplier").length
        ? visits.filter((visit) => visit.visitor_category === "contractor" || visit.visitor_category === "supplier").map((visit) => {
          const visitor = visitorById.get(visit.visitor_id);
          const linkedSupplierId = supplierByVisitId.get(visit.id) ?? "";
          const linkedSupplier = supplierById.get(linkedSupplierId);
          return <article key={visit.id} className="border-b border-slate-100 p-4 last:border-0 dark:border-slate-800">
            <p className="font-medium text-slate-950 dark:text-white">{visitor ? `${visitor.first_name} ${visitor.last_name}` : "Visitor"} · {visit.visitor_category}</p>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{visit.work_description ?? visit.visit_purpose} · {visit.work_area ?? visit.destination ?? "Work area not set"}</p>
            <p className="mt-1 text-xs text-slate-500">
              ERP supplier: {linkedSupplier?.name ?? (linkedSupplierId ? "Linked supplier unavailable" : "Not linked")}
              {visit.contractor_company ? ` · Visit company: ${visit.contractor_company}` : ""}
            </p>
            {canEditVisitors && <form action={linkEducationSecurityContractorSupplier} className="mt-2 flex flex-wrap items-end gap-2">
              <input type="hidden" name="visit_id" value={visit.id} />
              <label className="text-xs font-medium text-slate-600 dark:text-slate-400">Link supplier
                <select name="supplier_id" defaultValue={linkedSupplierId} className="mt-1 block min-w-56 rounded-lg border border-slate-300 bg-white px-2 py-1.5 dark:border-slate-700 dark:bg-slate-900">
                  <option value="">No ERP supplier link</option>
                  {(supplierOptionsResult.data ?? []).map((supplier) => <option key={supplier.id} value={supplier.id}>
                    {supplier.name}{supplier.is_active ? "" : " (inactive)"}
                  </option>)}
                </select>
              </label>
              <button className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold dark:border-slate-700">Save link</button>
            </form>}
          </article>;
        })
        : <EmptyState text="No contractor or supplier visits are available in this campus scope." />}
    </section>}

    {(canCreatePickupRecords || canEditPickupRecords) && <section id="pickup-authorizations" className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      <div className="border-b border-slate-200 p-4 dark:border-slate-800">
        <h2 className="font-semibold text-slate-950 dark:text-white">Student pickup controls</h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">Use verified student records and masked ID references. A pickup is approved only when the active authorization, name, and identity check match.</p>
      </div>
      {!canViewPickupStudents || pickupStudents.length === 0
        ? <EmptyState text="Student directory access and at least one accessible student are required for pickup workflows." />
        : <div className="space-y-5 p-4">
          {canEditPickupRecords && <form action={createEducationSecurityPickupAuthorization} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <h3 className="font-medium text-slate-900 dark:text-white sm:col-span-2 lg:col-span-3">Authorize a pickup person</h3>
            <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Student
              <select name="student_scope" required defaultValue="" className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900">
                <option value="" disabled>Select a student</option>
                {pickupStudents.map((student) => <option key={student.id} value={`${student.branch_id}|${student.id}`}>
                  {campusNameById.get(student.branch_id) ?? "Campus"} · {student.student_number} · {[student.first_name, student.other_names, student.last_name].filter(Boolean).join(" ")}
                </option>)}
              </select>
            </label>
            {canViewGuardianRelationships && <label className="text-sm font-medium text-slate-700 dark:text-slate-300 sm:col-span-2 lg:col-span-3">Verified guardian relationship (optional)
              <select name="guardian_relationship_id" defaultValue="" className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900">
                <option value="">No linked guardian relationship</option>
                {guardianRelationships.map((relationship) => {
                  const student = studentById.get(relationship.student_id);
                  const guardian = guardianProfileById.get(relationship.guardian_id);
                  if (!student || !guardian) return null;
                  return <option key={relationship.id} value={relationship.id}>
                    {student.student_number} · {guardian.first_name} {guardian.last_name} · {relationship.relationship}
                  </option>;
                })}
              </select>
              <span className="mt-1 block text-xs font-normal text-slate-500">When selected, the verified guardian profile supplies the person name and relationship. Otherwise, enter them below.</span>
            </label>}
            <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Authorized person
              <input name="authorized_person_name" maxLength={200} className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900" />
            </label>
            <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Relationship
              <input name="relationship_to_student" maxLength={80} className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900" />
            </label>
            <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Contact phone
              <input name="contact_phone" type="tel" maxLength={40} className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900" />
            </label>
            <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Masked ID reference
              <input name="identification_reference_masked" required maxLength={40} placeholder="For example, XXXX 1234" className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900" />
            </label>
            <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Valid from
              <input name="valid_from" type="date" required defaultValue={today} className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900" />
            </label>
            <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Valid until
              <input name="valid_until" type="date" className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900" />
            </label>
            <label className="text-sm font-medium text-slate-700 dark:text-slate-300 sm:col-span-2 lg:col-span-3">Authorization notes
              <textarea name="authorization_notes" maxLength={1000} rows={2} className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900" />
            </label>
            <div className="sm:col-span-2 lg:col-span-3">
              <button type="submit" className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800">Save authorization</button>
            </div>
          </form>}

          {canCreatePickupRecords && <form action={recordEducationSecurityPickupVerification} className="grid gap-3 rounded-lg border border-slate-200 p-4 sm:grid-cols-2 lg:grid-cols-3 dark:border-slate-800">
            <h3 className="font-medium text-slate-900 dark:text-white sm:col-span-2 lg:col-span-3">Verify a pickup</h3>
            <input type="hidden" name="idempotency_key" value={pickupVerificationIdempotencyKey} />
            <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Student
              <select name="student_scope" required defaultValue="" className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900">
                <option value="" disabled>Select a student</option>
                {pickupStudents.map((student) => <option key={student.id} value={`${student.branch_id}|${student.id}`}>
                  {campusNameById.get(student.branch_id) ?? "Campus"} · {student.student_number} · {[student.first_name, student.other_names, student.last_name].filter(Boolean).join(" ")}
                </option>)}
              </select>
            </label>
            <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Pickup person
              <input name="pickup_person_name" required maxLength={200} className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900" />
            </label>
            <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Masked ID reference
              <input name="verification_reference_masked" maxLength={40} placeholder="For example, XXXX 1234" className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900" />
            </label>
            <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
              <input name="identity_checked" type="checkbox" className="rounded border-slate-300" />
              Physical identity checked
            </label>
            <label className="text-sm font-medium text-slate-700 dark:text-slate-300 sm:col-span-2 lg:col-span-3">Verification notes
              <textarea name="notes" maxLength={1000} rows={2} className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900" />
            </label>
            {canApprovePickups && <label className="flex items-center gap-2 text-sm text-amber-800 dark:text-amber-200 sm:col-span-2">
              <input name="emergency_exception" type="checkbox" className="rounded border-amber-300" />
              Emergency exception (identity check and a reason are required)
            </label>}
            <div className="sm:col-span-2 lg:col-span-3">
              <button type="submit" className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800">Record pickup verification</button>
            </div>
          </form>}

          {canEditPickupRecords && <div>
            <h3 className="mb-2 font-medium text-slate-900 dark:text-white">Current authorizations</h3>
            {pickupAuthorizations.length ? <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {pickupAuthorizations.map((authorization) => {
                const student = studentById.get(authorization.student_id);
                return <article key={authorization.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div>
                    <p className="font-medium text-slate-950 dark:text-white">{authorization.authorized_person_name} · {authorization.relationship_to_student}</p>
                    <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{student ? `${student.student_number} · ${[student.first_name, student.other_names, student.last_name].filter(Boolean).join(" ")}` : "Student"} · {campusNameById.get(authorization.branch_id) ?? "Campus"}</p>
                    <p className="text-xs text-slate-500">{authorization.status.replaceAll("_", " ")} · valid {authorization.valid_from} to {authorization.valid_until ?? "no expiry"}</p>
                    {authorization.guardian_relationship_id && <p className="text-xs text-slate-500">Guardian relationship linked at authorization</p>}
                  </div>
                  {authorization.status === "active" && <form action={revokeEducationSecurityPickupAuthorization}>
                    <input type="hidden" name="authorization_id" value={authorization.id} />
                    <button type="submit" className="rounded-lg border border-rose-300 px-3 py-1.5 text-xs font-semibold text-rose-800 hover:bg-rose-50 dark:border-rose-800 dark:text-rose-200 dark:hover:bg-rose-950">Revoke</button>
                  </form>}
                </article>;
              })}
            </div> : <EmptyState text="No pickup authorizations are on record for this campus scope." />}
          </div>}
        </div>}
    </section>}

    {canViewPickups && <section id="pickups" className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      <div className="border-b border-slate-200 p-4 dark:border-slate-800">
        <h2 className="font-semibold text-slate-950 dark:text-white">Recent student pickup verifications</h2>
      </div>
      {pickups.length ? <div className="divide-y divide-slate-100 dark:divide-slate-800">
        {pickups.slice(0, 20).map((event) => <article key={event.id} className="flex flex-wrap items-start justify-between gap-3 p-4">
          <div>
            <p className="font-medium text-slate-950 dark:text-white">{event.pickup_person_name}</p>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{studentById.get(event.student_id)?.student_number ?? "Student"} · {campusNameById.get(event.branch_id) ?? "Campus"} · {new Date(event.occurred_at).toLocaleString()}</p>
          </div>
          <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${event.approval_status === "approved" ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200" : "bg-rose-50 text-rose-800 dark:bg-rose-950 dark:text-rose-200"}`}>
            {event.verification_outcome.replaceAll("_", " ")}
          </span>
        </article>)}
      </div> : <EmptyState text="No pickup verifications have been recorded." />}
    </section>}

    {canCreateIncidents && campuses.length > 0 && <section id="incident-report" className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
      <h2 className="font-semibold text-slate-950 dark:text-white">Report a security incident</h2>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">Record the incident promptly. Investigation notes and status changes are stored separately in the history.</p>
      <form action={reportEducationSecurityIncident} className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Campus
          <select name="branch_id" required defaultValue={campusId || undefined} className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900">
            <option value="" disabled>Select a campus</option>
            {campuses.map((campus) => <option key={campus.id} value={campus.id}>{campus.name}</option>)}
          </select>
        </label>
        <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Incident type
          <select name="category" required defaultValue="other" className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900">
            <option value="unauthorized_entry">Unauthorized entry</option>
            <option value="suspicious_activity">Suspicious activity</option>
            <option value="student_safety">Student safety</option>
            <option value="missing_badge">Missing badge</option>
            <option value="property_damage">Property damage</option>
            <option value="theft">Theft</option>
            <option value="security_threat">Security threat</option>
            <option value="unauthorized_pickup">Unauthorized pickup</option>
            <option value="vehicle">Vehicle</option>
            <option value="other">Other</option>
          </select>
        </label>
        <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Severity
          <select name="severity" required defaultValue="medium" className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900">
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="critical">Critical</option>
          </select>
        </label>
        <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Occurred at
          <input name="occurred_at" type="datetime-local" required className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900" />
        </label>
        <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Location
          <input name="location" maxLength={200} className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900" />
        </label>
        <label className="text-sm font-medium text-slate-700 dark:text-slate-300 sm:col-span-2 lg:col-span-3">Description
          <textarea name="description" required maxLength={5000} rows={3} className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900" />
        </label>
        <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Immediate action
          <textarea name="immediate_action" maxLength={3000} rows={2} className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900" />
        </label>
        <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Witness information
          <textarea name="witness_information" maxLength={2000} rows={2} className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900" />
        </label>
        <div className="sm:col-span-2 lg:col-span-3">
          <button type="submit" className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800">Submit incident report</button>
        </div>
      </form>
    </section>}

    {canViewIncidents && <section id="incidents" className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      <div className="border-b border-slate-200 p-4 dark:border-slate-800">
        <h2 className="font-semibold text-slate-950 dark:text-white">Security incidents</h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">Incident records are separate from the general visitor logbook.</p>
      </div>
      {incidents.length ? <div className="divide-y divide-slate-100 dark:divide-slate-800">
        {incidents.slice(0, 20).map((incident) => {
          const history = incidentHistoryById.get(incident.id) ?? [];
          return <article key={incident.id} className="p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-medium text-slate-950 dark:text-white">{incident.incident_reference} · {incident.category.replaceAll("_", " ")}</p>
            <span className="text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">{incident.severity} · {incident.status.replaceAll("_", " ")}</span>
          </div>
          <p className="mt-2 text-sm text-slate-700 dark:text-slate-300">{incident.description}</p>
          <p className="mt-1 text-xs text-slate-500">{campusNameById.get(incident.branch_id) ?? "Campus"} · {new Date(incident.occurred_at).toLocaleString()} · {incident.location ?? "Location not set"}</p>
          {incident.immediate_action && <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">Immediate action: {incident.immediate_action}</p>}
          {incident.witness_information && <p className="mt-2 whitespace-pre-wrap text-sm text-slate-600 dark:text-slate-400">Witness information: {incident.witness_information}</p>}
          {incident.assigned_investigator_id && <p className="mt-1 text-xs text-slate-500">Investigator assigned.</p>}
          {incident.resolution_summary && <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">Resolution: {incident.resolution_summary}</p>}
          <details className="mt-3 text-sm text-slate-600 dark:text-slate-400">
            <summary className="cursor-pointer font-medium">Investigation history ({history.length} events)</summary>
            {history.length
              ? <ol className="mt-2 space-y-2 border-l border-slate-200 pl-4 dark:border-slate-700">
                {history.map((entry) => <li key={entry.id}>
                  <p className="font-medium capitalize text-slate-800 dark:text-slate-200">{entry.event_type.replaceAll("_", " ")}</p>
                  <p className="text-xs">{new Date(entry.occurred_at).toLocaleString()}
                    {entry.previous_status && entry.new_status
                      ? ` · ${entry.previous_status.replaceAll("_", " ")} to ${entry.new_status.replaceAll("_", " ")}`
                      : ""}
                  </p>
                  <p className="mt-1 whitespace-pre-wrap text-sm">{entry.note}</p>
                </li>)}
              </ol>
              : <p className="mt-2 text-xs">No investigation history is available.</p>}
          </details>
          {canEditIncidents && !["closed", "resolved"].includes(incident.status) && <form action={updateEducationSecurityIncident} className="mt-3 grid gap-2 rounded-lg border border-slate-200 p-3 dark:border-slate-700">
            <input type="hidden" name="incident_id" value={incident.id} />
            <label className="text-xs font-medium text-slate-600 dark:text-slate-400">Investigation note
              <textarea name="note" required maxLength={3000} rows={2} className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 dark:border-slate-700 dark:bg-slate-900" />
            </label>
            {["under_review", "assigned", "in_progress", "escalated"].includes(incident.status) && <label className="text-xs font-medium text-slate-600 dark:text-slate-400">Resolution summary (required to resolve)
              <textarea name="resolution_summary" maxLength={3000} rows={2} className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 dark:border-slate-700 dark:bg-slate-900" />
            </label>}
            <div className="flex flex-wrap gap-2">
              {incident.status === "open" && <button name="event_type" value="reviewed" className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold dark:border-slate-700">Start review</button>}
              {["open", "under_review", "assigned", "in_progress"].includes(incident.status) && <button name="event_type" value="assigned" className="rounded-lg border border-blue-300 px-3 py-1.5 text-xs font-semibold text-blue-800 dark:border-blue-800 dark:text-blue-200">Assign to me</button>}
              {["under_review", "assigned", "in_progress", "escalated"].includes(incident.status) && <button name="event_type" value="investigation_note" className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold dark:border-slate-700">Add investigation note</button>}
              {["open", "under_review", "assigned", "in_progress"].includes(incident.status) && <button name="event_type" value="escalated" className="rounded-lg border border-amber-300 px-3 py-1.5 text-xs font-semibold text-amber-900 dark:border-amber-800 dark:text-amber-200">Escalate</button>}
              {["under_review", "assigned", "in_progress", "escalated"].includes(incident.status) && <button name="event_type" value="resolved" className="rounded-lg border border-emerald-300 px-3 py-1.5 text-xs font-semibold text-emerald-800 dark:border-emerald-800 dark:text-emerald-200">Resolve incident</button>}
            </div>
          </form>}
          {canApproveIncidents && incident.status === "resolved" && <form action={updateEducationSecurityIncident} className="mt-3 flex flex-wrap items-end gap-2">
            <input type="hidden" name="incident_id" value={incident.id} />
            <label className="text-xs font-medium text-slate-600 dark:text-slate-400">Closure note
              <input name="note" required maxLength={3000} className="mt-1 block w-72 rounded-lg border border-slate-300 bg-white px-2 py-1.5 dark:border-slate-700 dark:bg-slate-900" />
            </label>
            <button name="event_type" value="closed" className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white">Close resolved incident</button>
          </form>}
        </article>;
        })}
      </div> : <EmptyState text="No security incidents are available for this campus filter." />}
    </section>}

    {(canViewRestricted || canCreateRestricted || canEditRestricted) && <section id="restricted" className="rounded-xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-900 dark:bg-amber-950/30">
      <h2 className="font-semibold text-amber-950 dark:text-amber-100">Restricted access register</h2>
      {canViewRestricted && <p className="mt-1 text-sm text-amber-900 dark:text-amber-200">{restrictedCountResult.count ?? 0} current restriction(s) across the selected campus filter.</p>}
      {canCreateRestricted && campuses.length > 0 && <form action={createEducationSecurityRestriction} className="mt-4 grid gap-3 rounded-lg border border-amber-200 bg-white p-3 sm:grid-cols-2 lg:grid-cols-3 dark:border-amber-900 dark:bg-slate-950">
        <h3 className="font-semibold text-slate-900 sm:col-span-2 lg:col-span-3 dark:text-white">Record a restriction</h3>
        <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Campus
          <select name="branch_id" required defaultValue={campusId || undefined} className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900">
            <option value="" disabled>Select a campus</option>
            {campuses.map((campus) => <option key={campus.id} value={campus.id}>{campus.name}</option>)}
          </select>
        </label>
        <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Person name
          <input name="person_name" required maxLength={200} className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900" />
        </label>
        <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Masked ID reference (optional)
          <input name="identification_reference_masked" maxLength={40} placeholder="For example, XXXX 1234" className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900" />
        </label>
        <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Authorized classification
          <input name="authorized_classification" required maxLength={500} className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900" />
        </label>
        <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Effective date
          <input name="effective_on" type="date" required max={today} defaultValue={today} className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900" />
        </label>
        <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Review date
          <input name="review_on" type="date" required min={today} defaultValue={today} className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900" />
        </label>
        <label className="text-sm font-medium text-slate-700 dark:text-slate-300 sm:col-span-2 lg:col-span-3">Decision note
          <textarea name="decision_note" required maxLength={2000} rows={2} className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900" />
        </label>
        <button className="w-fit rounded-lg bg-amber-800 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-900 sm:col-span-2 lg:col-span-3">Save restricted-access record</button>
      </form>}
      {(canViewRestricted || canEditRestricted) && <div className="mt-4 space-y-3">
        {restrictedRecords.length ? restrictedRecords.map((record) => {
          const history = restrictionHistoryById.get(record.id) ?? [];
          const overdue = record.review_on < today;
          return <article key={record.id} className="rounded-lg border border-amber-200 bg-white p-4 dark:border-amber-900 dark:bg-slate-950">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 className="font-semibold text-slate-950 dark:text-white">{record.person_name} <span className="text-xs font-normal text-slate-500">{record.restriction_reference}</span></h3>
                <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">{record.authorized_classification}</p>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                  {campusNameById.get(record.branch_id) ?? "Campus"} · Effective {record.effective_on} · Review {record.review_on}
                  {record.identification_reference_masked ? ` · ID ${record.identification_reference_masked}` : ""}
                </p>
                <p className="mt-2 whitespace-pre-wrap text-sm text-slate-700 dark:text-slate-300">{record.decision_note}</p>
              </div>
              <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${overdue && ["active", "under_review"].includes(record.status)
                ? "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-200"
                : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200"}`}>
                {overdue && ["active", "under_review"].includes(record.status) ? "overdue review" : record.status.replaceAll("_", " ")}
              </span>
            </div>
            {history.length > 0 && <details className="mt-3 rounded-lg border border-slate-200 p-3 text-sm dark:border-slate-800">
              <summary className="cursor-pointer font-medium">Record history ({history.length})</summary>
              <ol className="mt-2 space-y-2">
                {history.map((entry) => <li key={entry.id} className="border-t border-slate-100 pt-2 dark:border-slate-800">
                  <p className="font-medium capitalize">{entry.event_type.replaceAll("_", " ")}</p>
                  <p className="text-xs text-slate-500">{new Date(entry.occurred_at).toLocaleString()}</p>
                  <p className="mt-1 whitespace-pre-wrap">{entry.note}</p>
                </li>)}
              </ol>
            </details>}
            {canEditRestricted && ["active", "under_review"].includes(record.status) && <form action={updateEducationSecurityRestriction} className="mt-3 grid gap-2 rounded-lg border border-slate-200 p-3 dark:border-slate-800">
              <input type="hidden" name="restriction_id" value={record.id} />
              <label className="text-xs font-medium text-slate-600 dark:text-slate-400">Required action note
                <textarea name="note" required maxLength={2000} rows={2} className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 dark:border-slate-700 dark:bg-slate-900" />
              </label>
              {record.status === "active" && <button name="event_type" value="reviewed" className="w-fit rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold dark:border-slate-700">Start review</button>}
              <div className="flex flex-wrap items-end gap-2">
                <label className="text-xs font-medium text-slate-600 dark:text-slate-400">Renew until
                  <input name="review_on" type="date" min={today} className="mt-1 block rounded-lg border border-slate-300 bg-white px-2 py-1.5 dark:border-slate-700 dark:bg-slate-900" />
                </label>
                <button name="event_type" value="renewed" className="rounded-lg border border-blue-300 px-3 py-1.5 text-xs font-semibold text-blue-800 dark:border-blue-800 dark:text-blue-200">Renew</button>
                {overdue && <button name="event_type" value="expired" className="rounded-lg border border-rose-300 px-3 py-1.5 text-xs font-semibold text-rose-800 dark:border-rose-800 dark:text-rose-200">Mark expired</button>}
                <button name="event_type" value="revoked" className="rounded-lg border border-rose-300 px-3 py-1.5 text-xs font-semibold text-rose-800 dark:border-rose-800 dark:text-rose-200">Revoke restriction</button>
              </div>
            </form>}
          </article>;
        }) : <EmptyState text="No restricted-access records are available for this campus filter." />}
      </div>}
      {canViewRestricted && restrictedRecords.length === 100 && <p className="mt-3 text-xs text-amber-900 dark:text-amber-200">Showing the first 100 records; use a campus filter to narrow the register.</p>}
    </section>}

      {(canViewVisitors || canCheckInOut) && <section id="muster" className="rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-900 dark:bg-red-950/30">
        <h2 className="font-semibold text-red-950 dark:text-red-100">Visitor muster accountability</h2>
        <p className="mt-1 text-sm text-red-900 dark:text-red-200">Record the latest muster status for each visitor currently checked in. Each update is retained in the event history.</p>
        {activeMusterVisits.length ? <div className="mt-4 grid gap-3 md:grid-cols-2">
          {activeMusterVisits.map((visit) => {
            const visitor = visitorById.get(visit.visitor_id);
            const latest = latestMusterByVisitId.get(visit.id);
            return <article key={visit.id} className="rounded-lg border border-red-200 bg-white p-3 dark:border-red-900 dark:bg-slate-950">
              <h3 className="font-semibold text-slate-950 dark:text-white">{visitor ? `${visitor.first_name} ${visitor.last_name}` : "Visitor"}</h3>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{campusNameById.get(visit.branch_id) ?? "Campus"} · Checked in {visit.checked_in_at ? new Date(visit.checked_in_at).toLocaleString() : "—"}</p>
              {latest ? <p className="mt-2 text-sm text-slate-700 dark:text-slate-300">
                Latest: <span className="font-semibold capitalize">{latest.muster_status.replaceAll("_", " ")}</span>
                {latest.muster_location ? ` · ${latest.muster_location}` : ""} · {new Date(latest.recorded_at).toLocaleString()}
                {latest.notes ? <span className="mt-1 block whitespace-pre-wrap text-xs">{latest.notes}</span> : null}
              </p> : <p className="mt-2 text-sm font-medium text-amber-800 dark:text-amber-200">No muster status recorded.</p>}
              {canCheckInOut && <form action={recordEducationSecurityMuster} className="mt-3 grid gap-2 rounded-lg border border-slate-200 p-3 dark:border-slate-800">
                <input type="hidden" name="visit_id" value={visit.id} />
                <label className="text-xs font-medium text-slate-600 dark:text-slate-400">Muster location (optional)
                  <input name="muster_location" maxLength={200} className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 dark:border-slate-700 dark:bg-slate-900" />
                </label>
                <label className="text-xs font-medium text-slate-600 dark:text-slate-400">Muster note
                  <input name="notes" required maxLength={1000} className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 dark:border-slate-700 dark:bg-slate-900" />
                </label>
                <div className="flex flex-wrap gap-2">
                  <button name="muster_status" value="accounted_for" className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white">Accounted for</button>
                  <button name="muster_status" value="unaccounted_for" className="rounded-lg bg-rose-700 px-3 py-1.5 text-xs font-semibold text-white">Unaccounted for</button>
                  <button name="muster_status" value="not_applicable" className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold dark:border-slate-700">Not applicable</button>
                </div>
              </form>}
            </article>;
          })}
        </div> : <EmptyState text="No visitors are currently checked in at the selected campus." />}
      </section>}

    <nav id="reports" className="flex flex-wrap gap-2 text-sm">
      {canCreateVisitors && <Link href="#visitor-registration" className="rounded-lg border border-slate-300 px-3 py-2 font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200">Register visitor</Link>}
      {(canViewVisitors || canEditVisitors || canCheckInOut) && <Link href="#visitors" className="rounded-lg border border-slate-300 px-3 py-2 font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200">Visitor logbook</Link>}
      {(canCheckInOut || canEditVisitors) && <Link href="#active-visitors" className="rounded-lg border border-slate-300 px-3 py-2 font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200">Live visitor queue</Link>}
      {canApproveVisitors && <Link href="#approvals" className="rounded-lg border border-slate-300 px-3 py-2 font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200">Visitor approvals</Link>}
      {canViewVisitors && <Link href="#contractors" className="rounded-lg border border-slate-300 px-3 py-2 font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200">Contractor visits</Link>}
      {(canCreatePickupRecords || canEditPickupRecords) && <Link href="#pickup-authorizations" className="rounded-lg border border-slate-300 px-3 py-2 font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200">Pickup controls</Link>}
      {canViewPickups && <Link href="#pickups" className="rounded-lg border border-slate-300 px-3 py-2 font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200">Pickup history</Link>}
      {canViewIncidents && <Link href="#incidents" className="rounded-lg border border-slate-300 px-3 py-2 font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200">Incident register</Link>}
      {canCreateIncidents && <Link href="#incident-report" className="rounded-lg border border-slate-300 px-3 py-2 font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200">Report incident</Link>}
      {(canViewRestricted || canCreateRestricted || canEditRestricted) && <Link href="#restricted" className="rounded-lg border border-slate-300 px-3 py-2 font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200">Restricted access</Link>}
      {(canViewDashboard || canEditVisitors) && <Link href="#settings" className="rounded-lg border border-slate-300 px-3 py-2 font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200">Approval settings</Link>}
      {(canViewVisitors || canCheckInOut) && <Link href="#muster" className="rounded-lg border border-slate-300 px-3 py-2 font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200">Visitor muster</Link>}
      {canLoadVisitors && <Link href={securityExportHref("visits")} className="rounded-lg border border-slate-300 px-3 py-2 font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200">Export visits CSV</Link>}
      {canViewIncidents && <Link href={securityExportHref("incidents")} className="rounded-lg border border-slate-300 px-3 py-2 font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200">Export incidents CSV</Link>}
      {canViewPickups && <Link href={securityExportHref("pickups")} className="rounded-lg border border-slate-300 px-3 py-2 font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200">Export pickups CSV</Link>}
      {(canViewDashboard || canViewVisitors || canEditVisitors || canViewPickups || canViewIncidents || canViewRestricted) && <Link href="#security-notifications" className="rounded-lg border border-slate-300 px-3 py-2 font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200">Security notifications</Link>}
    </nav>
  </main>;
}

function Metric({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return <article className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
    <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">{icon}<p className="text-sm">{label}</p></div>
    <p className="mt-3 text-2xl font-bold tabular-nums text-slate-950 dark:text-white">{value}</p>
  </article>;
}

function EmptyState({ text }: { text: string }) {
  return <p className="p-6 text-sm text-slate-600 dark:text-slate-400">{text}</p>;
}
