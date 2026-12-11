import { NextRequest, NextResponse } from "next/server";
import { getAccessibleEducationCampuses } from "@/lib/education/access";
import { getCurrentOrgContext } from "@/lib/organizations/current";
import { canTabPermission } from "@/lib/rbac/permissions";
import { createClient } from "@/lib/supabase/server";

const PAGE_SIZE = 100;
const MAX_EXPORT_ROWS = 10000;
type ReportType = "visits" | "incidents" | "pickups";

function csvCell(value: unknown): string {
  let text = String(value ?? "");
  if (/^[\t\r\n ]*[=+\-@]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

function csvResponse(report: ReportType, rows: string[][]): NextResponse {
  const body = rows.map((row) => row.map(csvCell).join(",")).join("\r\n");
  return new NextResponse(body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="school-security-${report}-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}

export async function GET(request: NextRequest): Promise<NextResponse> {
  const url = new URL(request.url);
  const reportValue = url.searchParams.get("report") ?? "visits";
  if (!["visits", "incidents", "pickups"].includes(reportValue)) {
    return NextResponse.json({ error: "Unsupported security report." }, { status: 400 });
  }
  const report = reportValue as ReportType;
  const search = (url.searchParams.get("visitor_search") ?? "").trim().slice(0, 100);
  const context = await getCurrentOrgContext();
  if (!context) return NextResponse.redirect(new URL("/login", request.url));

  const hasPermission = report === "visits"
    ? await Promise.all([
      canTabPermission("education_security", "security", "visitors", "view"),
      canTabPermission("education_security", "security", "visitors", "edit"),
      canTabPermission("education_security", "security", "approvals", "approve"),
      canTabPermission("education_security", "security", "checkin", "edit"),
    ]).then((permissions) => permissions.some(Boolean))
    : report === "incidents"
      ? await canTabPermission("education_security", "security", "incidents", "view")
      : await canTabPermission("education_security", "security", "pickup", "view");
  if (!hasPermission) return NextResponse.json({ error: "You do not have permission to export this report." }, { status: 403 });

  const { campuses } = await getAccessibleEducationCampuses(context.orgId, context.userId);
  const requestedCampus = url.searchParams.get("campus");
  if (requestedCampus && !campuses.some((campus) => campus.id === requestedCampus)) {
    return NextResponse.json({ error: "The selected campus is not accessible." }, { status: 403 });
  }
  const branchIds = requestedCampus ? [requestedCampus] : campuses.map((campus) => campus.id);
  const campusNameById = new Map(campuses.map((campus) => [campus.id, campus.name]));
  const supabase = await createClient();
  const rows: string[][] = [];
  let totalCount = 0;

  if (report === "visits") {
    rows.push([
      "Campus", "Visitor reference", "First name", "Last name", "Category", "Purpose",
      "Host", "Destination", "Contractor company", "Status", "Expected arrival",
      "Expected departure", "Checked in", "Checked out",
    ]);
    if (branchIds.length) {
      for (let offset = 0; ; offset += PAGE_SIZE) {
        const { data, error } = await supabase.rpc("education_security_search_visits", {
          p_org_id: context.orgId,
          p_branch_ids: branchIds,
          p_search: search || null,
          p_limit: PAGE_SIZE,
          p_offset: offset,
        });
        if (error) {
          console.error("Could not export security visit history:", error.message);
          return NextResponse.json({ error: "Could not export visitor history." }, { status: 500 });
        }
        if (offset === 0) {
          totalCount = data?.[0]?.total_count ?? 0;
          if (totalCount > MAX_EXPORT_ROWS) {
            return NextResponse.json({ error: "Narrow the campus or search filter to export 10,000 rows or fewer." }, { status: 413 });
          }
        }
        if (!data?.length) break;
        rows.push(...data.map((visit) => [
          campusNameById.get(visit.branch_id) ?? "Campus",
          visit.visitor_reference,
          visit.visitor_first_name,
          visit.visitor_last_name,
          visit.visitor_category,
          visit.visit_purpose,
          visit.host_name ?? "",
          visit.destination ?? "",
          visit.contractor_company ?? "",
          visit.status,
          visit.expected_arrival_at,
          visit.expected_departure_at ?? "",
          visit.checked_in_at ?? "",
          visit.checked_out_at ?? "",
        ]));
        if (offset + data.length >= totalCount) break;
      }
    }
  } else {
    if (report === "incidents") {
      rows.push(["Campus", "Incident reference", "Category", "Severity", "Status", "Occurred at", "Location", "Description", "Immediate action", "Resolution"]);
      if (branchIds.length) {
        for (let offset = 0; ; offset += PAGE_SIZE) {
          const { data, error, count } = await supabase.from("education_security_incidents")
            .select("id, branch_id, incident_reference, category, severity, status, occurred_at, location, description, immediate_action, resolution_summary", { count: "exact" })
            .eq("org_id", context.orgId)
            .in("branch_id", branchIds)
            .order("occurred_at", { ascending: false })
            .range(offset, offset + PAGE_SIZE - 1);
          if (error) {
            console.error("Could not export security incidents:", error.message);
            return NextResponse.json({ error: "Could not export the incidents report." }, { status: 500 });
          }
          if (offset === 0) {
            totalCount = count ?? 0;
            if (totalCount > MAX_EXPORT_ROWS) {
              return NextResponse.json({ error: "Narrow the campus filter to export 10,000 rows or fewer." }, { status: 413 });
            }
          }
          if (!data?.length) break;
          rows.push(...data.map((incident) => [
            campusNameById.get(incident.branch_id) ?? "Campus",
            incident.incident_reference,
            incident.category,
            incident.severity,
            incident.status,
            incident.occurred_at,
            incident.location ?? "",
            incident.description,
            incident.immediate_action ?? "",
            incident.resolution_summary ?? "",
          ]));
          if (offset + data.length >= totalCount) break;
        }
      }
    } else {
      rows.push(["Campus", "Pickup person", "Outcome", "Approval", "Identity checked", "Notes", "Occurred at"]);
      if (branchIds.length) {
        for (let offset = 0; ; offset += PAGE_SIZE) {
          const { data, error, count } = await supabase.from("education_security_pickup_events")
            .select("id, branch_id, pickup_person_name, verification_outcome, approval_status, identity_checked, notes, occurred_at", { count: "exact" })
            .eq("org_id", context.orgId)
            .in("branch_id", branchIds)
            .order("occurred_at", { ascending: false })
            .range(offset, offset + PAGE_SIZE - 1);
          if (error) {
            console.error("Could not export security pickups:", error.message);
            return NextResponse.json({ error: "Could not export the pickups report." }, { status: 500 });
          }
          if (offset === 0) {
            totalCount = count ?? 0;
            if (totalCount > MAX_EXPORT_ROWS) {
              return NextResponse.json({ error: "Narrow the campus filter to export 10,000 rows or fewer." }, { status: 413 });
            }
          }
          if (!data?.length) break;
          rows.push(...data.map((pickup) => [
            campusNameById.get(pickup.branch_id) ?? "Campus",
            pickup.pickup_person_name,
            pickup.verification_outcome,
            pickup.approval_status,
            pickup.identity_checked ? "yes" : "no",
            pickup.notes ?? "",
            pickup.occurred_at,
          ]));
          if (offset + data.length >= totalCount) break;
        }
      }
    }
  }

  return csvResponse(report, rows);
}
