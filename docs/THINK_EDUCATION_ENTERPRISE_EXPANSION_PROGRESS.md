# Think Education Enterprise Expansion

## Phase 0 — Gap assessment and implementation roadmap

### Status

**Phase 0 assessment complete — static source review. Phase 1 is in progress.**
Phase 1 source changes have been drafted, but the migration has not been
applied and implementation has not passed type-check or runtime validation.
Phases 2 and 3 are in progress; Phases 4–17 remain **Not Started**.

This assessment records what was found in the repository, not what is enabled
for any particular school. The repository was reviewed without connecting to a
live Supabase project. Migration application state, tenant data, provider
credentials, production configuration, and end-to-end behavior therefore
remain unverified. “Not found” means no dedicated capability was identified
in the inspected Think Education surfaces; it is not proof that no separately
branded shared-product capability exists.

## Phase 1 — Procurement implementation status

**In progress; not ready for deployment or completion.** The current source
changes add an Education requisition-to-purchase workflow while retaining the
shared ERP supplier, purchase, product, inventory, bank transaction, and
accounting records as the authoritative ledgers.

Drafted in source:

- Campus-scoped requisitions, reviewer separation-of-duties, and conversion
  into the existing shared `purchases` and `purchase_items` records.
- Transactional goods receipts that update shared received quantities and
  stock, supplier invoices with line-level matching, and payment allocations
  linked to shared payable balances and journal/bank records.
- A supplier directory editor over the existing shared `suppliers` table,
  Education permission routes, campus-facing workspace, and Education
  Approvals queue entries for requisitions and matched invoices.
- A correction workflow that voids disputed invoices with an audit reason so
  corrected invoice details can be re-entered without deleting history.
- Campus-scoped RLS supports request creators with edit access reading their
  own drafts and invoice editors reading the details required for payment or
  correction. Receipt and invoice RPCs also reject duplicate purchase lines.
- Create-only users can read their own requisitions and invoices after saving;
  they do not gain access to other users' records through those policies.
- Approvers and supplier editors have scoped read access to the procurement
  queues and shared supplier directory where their action permissions require it.
- Goods receipt creators can read the receipts they recorded, and supplier
  creation-only users can load the shared supplier directory for the create form.
- Review RPCs explicitly reject a missing decision rather than allowing SQL
  null semantics to fall through into the approval path.

Not verified or complete:

- The additive migration
  `supabase/migrations/20261201100000_education_procurement.sql` has not been
  applied or exercised against a database.
- Type-checking could not run because the command sandbox does not provide a
  supported Windows containment backend. The local browser endpoint was also
  unavailable, so no UI smoke test was possible.
- The workspace diagnostics tool reported no TypeScript errors in the three
  changed procurement TypeScript files. This is not a substitute for a full
  project type-check or a runtime test.
- Cross-tenant/campus RLS, RPC transaction behavior, accounting mappings,
  shared purchase payment boundaries, and migration upgrade behavior still
  require validation in a non-production Supabase environment.
- Supplier credit notes continue to use the existing shared purchase-return
  workflow; this phase does not create a second returns or payable ledger.

## Phase 2 — Visitor & School Security

**In progress; visitor lifecycle slice drafted, not deployment-ready.** Phase 2 inspection found reusable
Education student and guardian profiles, verified guardian-student
relationships, staff records, campus scopes, product permissions, secure
Education document storage, notifications, audit logging, and the shared
supplier directory. The reviewed Education surfaces did not show a dedicated
visitor logbook, visitor approval/check-in workflow, pickup authorization
workflow, security incident register, or restricted-access register. This is
a source review, not proof that no separate shared-product workflow exists.

Implementation decisions:

- Keep student, guardian, staff, campus, and supplier records authoritative;
  security records reference existing organization/campus records rather than
  introducing duplicate directories.
- Link pickup authorizations and events to existing students and, when
  applicable, verified guardian-student relationships.
- Keep restricted-access records behind a distinct permission module and RLS
  policy; ordinary visitor records must not expose restriction reasons.
- Store masked identity references only in the initial schema; do not retain
  raw identification numbers or document images in visitor tables.
- Preserve visit, approval, pickup, incident, restriction, and muster history
  in separate append-oriented records.

Drafted so far:

- An additive campus-scoped schema for visitor visits, approvals and events,
  pickup authorizations and verification events, contractors, incidents and
  investigation history, restricted access and review history, approval
  settings, and emergency muster accountability.
- Education permission registry entries, administrator and security-officer
  role presets, School Security navigation links, Think Education route
  entitlement mapping, and corresponding database row types.
- A campus-filtered, permission-aware security dashboard with exact-count KPIs
  and recent visitor, pickup, incident, and restricted-register summaries.
- A transactional visitor-registration RPC that creates visitor and visit
  records together, applies the campus/category/destination approval setting,
  writes visit history and audit events, and stores masked ID references only.
  Database constraints reject unmasked ID references, and direct authenticated
  inserts to visitor/visit tables are withheld so registration uses the RPC.
- Transactional visitor approval/rejection and check-in/check-out RPCs with
  row locking, campus permission checks, valid-state transitions, append-only
  event history, and audit records; server actions and page forms now exercise
  these transitions.
- Expandable visitor event timelines in the campus logbook, including status
  transitions and the associated approval note for each loaded visit.
- Visitor cancellation is a transactional RPC limited to visits that have not
  started; it requires a reason and records both an event and an audit entry.
- Checked-in visitors can receive a QR badge containing a random token;
  only its SHA-256 hash is stored. Staff can verify the QR with a camera or a
  scanner input, print the badge without exposing the raw token in a URL, and
  record a physical badge return that invalidates its QR token.
- Security incidents can be reported and then reviewed, assigned to the current
  investigator, escalated, documented, resolved, and closed by an approver.
  Status transitions and investigation notes are recorded transactionally in
  append-only history and the organization audit log.
- Restricted-access records can be created with masked identity references,
  effective/review dates, and a decision note; authorized staff can start a
  review, renew, revoke, or mark overdue records expired. Mutations use
  campus-scoped transactional RPCs and write append-only history and audit
  entries. Restricted record reads remain limited to the separate
  restricted-access view/edit permissions.
- Authorized security staff can configure visitor approval rules by campus,
  visitor category, and optional destination; exact-destination rules take
  precedence over the category-wide rule used during registration.
- Checked-in visitors can be accounted for during a muster, with location and
  a required note. Each status is appended to muster history and the audit log;
  the screen shows the most recent status for each checked-in visitor.
- Visitor history is searchable by visitor name/reference and visit details,
  campus-filtered, and paginated in 50-record pages. Live check-in/out controls
  remain in a separate queue so history pagination does not hide current visits.
- Contractor and supplier visits can be linked to active suppliers from the
  shared ERP supplier directory. The link is organization-scoped, retained on
  the visit, and written to visit history and the audit log; only supplier
  names/status are exposed to School Security.
- CSV exports are available for filtered visitor history, incident records,
  and pickup verification records. Exports enforce campus and feature
  permissions and reject exports larger than 10,000 rows.
- Campus-scoped in-app security notifications are generated by visitor,
  denied/emergency pickup, incident, restriction, and unaccounted-muster
  events. Restricted notifications require restricted-register view access;
  ordinary security notifications require scoped security permissions.
- Pickup-authorization create/revoke and pickup-verification RPCs with
  campus/student matching, active-date and identity checks, denied-attempt
  logging, and emergency exceptions requiring identity verification, a reason,
  and approval permission. Verification submissions are idempotent and return
  their authorized/denied/exception outcome to the operator. Authorizations
  can optionally link to a verified guardian relationship; the RPC checks the
  selected relationship belongs to the student and uses the active guardian's
  profile name and relationship.
- Masked identity-reference formats are enforced in the database, and direct
  authenticated inserts to visitor/visit records are withheld so the
  transactional registration RPC remains the mutation path.
- Approval-only and check-in users receive the scoped visit/name reads needed
  for their workflow, without granting restricted-register access.

Not implemented or verified yet:

- Student/staff muster accountability is not covered by the current
  visit-linked muster schema; the implemented muster UI covers checked-in
  visitors only.
- Database migration execution, SQL/RLS/RPC tests, full project type-check,
  and browser workflow validation remain environment-dependent. Editor
  diagnostics found no errors in the changed security page, actions, route,
  and database typings. The project `npm run typecheck`, ESLint, and Next.js
  build tasks completed successfully in the workspace.
- The schema remains undeployed and the phase is not deployment-ready until
  migration behavior and cross-organization/campus role isolation are tested
  in a non-production Supabase environment.

## Phase 3 — Advanced Parent & Guardian Portal

**In progress; existing portal inspected and child selection/data loading
improved. Not deployment-ready or complete.** The current portal is an
established integration surface, so this phase extends it rather than creating
new student, guardian, finance, payment, academic, notification, or messaging
systems.

Existing capabilities confirmed in source:

- Guardian accounts can be claimed using a verified account email and an
  active guardian profile. The portal data RPC is limited to active linked
  guardians in approved organizations with Think Education access and verified
  guardian-student relationships.
- The portal already integrates attendance history, published results and
  report cards, fee balances and Paystack checkout/receipts, timetable and
  school schedules, published assignments, announcements, in-app and optional
  email/SMS preferences, guardian contact updates, parent-teacher meeting
  booking, and a guardian AI assistant.
- Several sensitive data RPCs and assignment policies independently check the
  signed-in guardian-to-student relationship. Paystack completion is handled
  server-side through provider verification and an idempotent payment attempt;
  a browser redirect alone does not post a fee payment.
- Existing household selection was validated against the returned linked-child
  set, but the dashboard defaulted to showing all children and child-specific
  follow-up requests were made for every linked child before selection.

Implemented in this slice:

- The dashboard now defaults to one child selected from the server-returned
  verified relationship set. A supplied student ID is accepted only when it is
  in that set; an unknown ID falls back to the first linked child. The selector
  offers linked children only and no longer defaults to an all-children detail
  view.
- Attendance, schedule, published report-card, fee-receipt, assignment,
  and meeting follow-up queries use the selected child where those RPCs accept
  a student ID. The existing Paystack fee-status RPC returns all linked
  children's open-charge summaries; the page filters those rows to the
  selected child on the server before rendering. Existing database
  authorization remains authoritative; the query-string selection is not
  treated as an access grant.
- Added unit coverage for valid child selection, invalid-ID fallback, and the
  no-linked-child case.
- The assignment time window reuses the timestamp captured for the current
  server render, avoiding a render-time `Date.now()` purity diagnostic.
- Guardians can submit absence notices, leave requests, excursion/transport/medical-update requests, and general consent items through the existing support-request workflow. The new RPC derives the campus and verifies the guardian-student relationship; submissions write an audit entry and remain separate from attendance records.
- Guardians can record granted, denied, or withdrawn consent events for their linked students through an additive RPC over the existing `education_student_consent_events` table. Signer and relationship fields are bounded and every event is audited.
- Guardians can view only their own active transport assignment, route, pickup/drop-off stops, permitted route contact, and vehicle details for the selected linked child. The RPC requires a verified relationship, active guardian/account, approved organization, and Think Education entitlement.
- Guardian support requests now expose non-internal response history and allow an authenticated requester to reply through the existing support-response RPC. Internal staff notes remain excluded.
- Guardians can cancel a scheduled meeting that is reserved for their own
  guardian profile. The portal submits a bounded optional reason through the
  existing transactional `education_cancel_ptm` RPC, which rechecks the current
  guardian, scheduled state, organization, and campus authorization. It does
  not add a parallel meeting or booking ledger.
- The focused guardian portal test, project ESLint task, and complete project
  TypeScript check pass. Editor diagnostics report no errors in the touched
  portal files.
- The production build compiled the application but failed during Next.js
  build-time TypeScript processing because Node exhausted its approximately
  2 GB heap. A retry with an increased heap did not produce a verifiable
  completion result; production build success is therefore not claimed.

Not implemented or verified yet:

- The existing `education_get_guardian_portal()` RPC still constructs summary
  data for every linked child before the page filters the rendered dashboard.
  The Paystack fee-status RPC also returns open-charge summaries for every
  linked child. Dedicated lightweight child-list and selected-child detail
  RPCs are needed to eliminate this server-side over-fetch fully.
- Guardian relationship records do not currently encode independent financial
  responsibility or per-category access. Fee access therefore still follows
  the verified guardian-student relationship; do not treat independent
  financial authorization as implemented.
- Parent-teacher direct messaging remains built on support/meeting workflows; a dedicated real-time chat or staff inbox was not added.
  Guardian-authorized
  health information, and account access/session history were not identified
  in the inspected portal surface. Reuse existing workflows and permissions
  before adding any of these capabilities.
- The additive `20261218120000_education_phase3_guardian_workflows.sql` migration has not been applied or exercised against a live/non-production Supabase database. RLS, RPC transaction behavior, support-response ownership, transport relationship isolation, consent withdrawal semantics, and migration upgrade behavior require database validation.
- No live Supabase migration/RLS validation, provider integration run, browser
  workflow, or mobile responsiveness test was performed for this phase.

Phase 4 has not been started.

## Executive assessment

Think Education is already a substantial school-management product inside a
multi-tenant ERP. It has student and staff records, campus-scoped academic
management, admissions, attendance, examinations and results, fee billing,
guardian access, documents, discipline, transport, notifications, reports,
approvals, and integrations. The expansion should extend these capabilities
and connect them to shared ERP services, not create parallel student, staff,
class, accounting, inventory, transport, hostel, identity, or settings systems.

The strongest implementation foundations are shared organization membership
and authentication, product entitlements, product-specific permission
matrices, Education campus scopes, business-location records, server-side
Supabase access, and database RLS. These are architectural foundations—not
proof that every existing Education query or policy has been runtime-tested
for tenant and campus isolation.

The clearest confirmed gaps are dedicated visitor check-in/security, facilities
maintenance workflows, clinic operations, canteen/meal management, Education
offline data capture/synchronization, a reusable question-bank/online-exam
engine, and a configurable cross-module automation engine. Other phases have
meaningful partial implementations and should be scoped as extensions.

## Assessment method and limits

- Reviewed the Think Education route inventory and representative server pages,
  actions, components, access helpers, core schema, selected migrations, and
  project integration documentation.
- Verified the source-level behavior described below where specific pages or
  helpers are cited.
- Did not apply or execute migrations, query a live database, validate
  organization-specific settings, send provider messages, or perform a
  penetration test.
- Did not infer that a migration has been applied merely because it exists in
  the repository.
- Treat product-specific omissions as candidates for a targeted second
  verification before implementation, especially where a shared ERP module
  may own the capability.
- The route and migration inventory also covers existing admissions, student
  and staff management, attendance, accounting, portals, and support workflows;
  their presence does not establish that migrations are deployed or every
  production edge case is verified.

### Status definitions

- **Existing / reuse:** A shared or Education capability already provides the
  authoritative record or workflow; integrate with it.
- **Partial:** A related workflow exists, but the phase’s full scope is not
  demonstrated.
- **Missing in inspected Education surface:** No dedicated Education workflow
  was identified; validate shared-product ownership before building.
- **Not Started:** No implementation work for this expansion phase.

## Architecture and existing shared foundations

### Authentication, organization, product, and campus access

- Organization context is resolved from the active organization and requires
  an active membership and an approved organization; organization access
  expiry is also checked.
- Product subscriptions/entitlements and member product assignments are
  separate from module permissions and campus scopes. Product access and
  server-side role/tab permission checks are implemented in the shared
  authorization layer.
- Education campus scope is stored in `education_member_branch_scopes`.
  Education campuses reference shared `business_locations`; the access helper
  returns active registered locations filtered to the member’s organization
  or branch scopes.
- Representative Education pages apply organization and accessible-campus
  filters in their queries. The repository uses Supabase RLS, but this
  assessment did not exhaustively enumerate or execute every Education table
  policy. Every new action, RPC, storage operation, and worker still needs
  independent authorization review and tenant/campus-isolation tests.
- Guardian access is a separate portal experience connected to Education
  guardian/student relationships; it should not create a second student
  identity or bypass the signed-in user’s verified relationship.

### Shared products and records to reuse

| Existing capability | Reuse boundary for the expansion |
| --- | --- |
| Student Management / Education student records | Keep one authoritative student identity, enrollment history, guardian links, and campus placement. Extend the existing student profile; do not create a second student registry. |
| Staff & HR / Payroll | Reuse shared staff identity and payroll where available. Education currently has its own staff records and related employment/qualification/contract history, so first establish the authoritative employee record and synchronization boundary; do not add another HR or payroll master. |
| Classes, sections, academic years, terms, subjects, and timetables | Extend Education’s existing academic records and class-subject assignments. Do not create a parallel class roster or calendar. |
| Accounting, expenses, and payment records | Keep the shared ledger, accounting periods, mappings, and payment methods authoritative. Education fee charges and billing batches should post through existing accounting seams rather than a new school cashbook. |
| Inventory, suppliers, purchases, and returns | Reuse ERP product, location, stock, supplier, purchase, and return records. Add Education-specific request/approval/receiving steps only where the shared workflow does not provide them. |
| Transport and Hostel | The inspected Education area already has a transport workflow. Confirm the scope of any shared Transport or Hostel product before adding features; link to existing student and campus IDs rather than building duplicate registries. |
| User Management, roles, product entitlements, and Settings | Extend the existing organization/member/product permission and settings surfaces. Do not create a second login, role engine, product access list, or organization configuration store. |
| Approvals, audit, documents, and communications | Reuse shared approval, audit, document-storage, notification, email/SMS, and consent patterns where appropriate; add Education-specific permissions and data classifications rather than bypassing them. |

### UI, integration, and migration conventions

- The application uses Next.js App Router, React, TypeScript, Tailwind CSS, and
  Supabase. Education pages commonly use server components, server actions,
  permission-aware forms, campus filters, paginated lists, and explicit
  user-facing error states.
- Existing Education actions and form controls include pending/loading states;
  new forms should follow these patterns and reuse the Education submit-button
  helper where applicable.
- Supabase schema changes are additive migrations under
  `supabase/migrations/`; do not edit an already-applied migration. Migration
  deployment must be a separate, approved rollout step.
- The project has Vitest, ESLint, TypeScript type-checking, and Next.js build
  scripts. Their existence does not establish that the database or integrations
  are covered by automated end-to-end tests.
- Existing documented integrations include guardian Paystack checkout,
  announcement email/SMS, Google Classroom, and Gemini AI. They require
  configuration and migration/deployment steps; repository documentation is
  not evidence that a specific deployment is configured or operational.

## Existing Think Education feature inventory

The following is established in the inspected source/migration inventory and
should be treated as the baseline for the expansion. Runtime readiness remains
unverified.

| Area | Existing capability and known limits |
| --- | --- |
| Student Information System | Student directory, create/edit, CSV import/export, duplicate handling, consent, campus assignment, enrollment, and a multi-section student profile exist. Historical progression and a fully consistent 360-degree workflow remain partial; student-profile permission/grant migrations require deployment verification. |
| Admissions | Application lifecycle, offers, document review, and enrollment exist. Rich applicant-to-student conversion and complete consent/profile coverage remain partial. |
| Academic structure | Academic years and terms, classes, departments, subject catalog, class-subject/teacher assignments, curriculum, timetables, classrooms, and lesson-planning/logbook surfaces exist. Room integration, timetable conflict handling, and end-to-end lesson coverage remain verification/gap areas. |
| Attendance | Student, lesson, and staff attendance workflows and reports exist. Cross-campus historical edge cases and complete report/export behavior need validation. |
| Assessment and results | Weighted assessment components, examination/result entry and publication, report cards, and promotion/graduation exist. Report-card variants and assessment revision workflows need live workflow verification; this is not evidence of an online exam/question-bank engine. |
| Fees and collections | Fee categories, versioned fee structures, billing batches, charges, concessions, payment plans, receipts, aging/collection reporting, corrections, and refunds exist. Reversal/posting and installment edge cases need live verification. Enrollment billing requests are subject to Finance preview/review/post controls. |
| Accounting | Education accounting includes accounting foundation and uses shared organization chart-of-account and journal primitives, with Education mappings/source journals. Journals, periods, controls, petty cash, and bank-reconciliation foundations exist; dedicated accounting administration/UI is less complete than the underlying foundation. Do not create a second ledger. |
| Staff, HR, and payroll | Education staff profiles, HR records, attendance, leave, transfers, and payslip/payment workflows exist, and Education staff are linked with organization/HRM/payroll records. Verify authoritative employee identity, product-role linkage, contracts, analytics, and transfer approvals before expanding. Do not add a separate payroll engine. |
| Library and inventory | Education has a library catalog/loans and inventory-asset area. Copy availability, bulk operations, and large-list performance require validation; stock procurement should use shared ERP purchasing/inventory. |
| Transport | Education has routes, vehicles, student assignments, utilization, summary reporting, and pagination. Validate any additional trip/fleet features and branch-scoped RPC behavior before extending. |
| Portals and communications | Guardian, student, and teacher portal routes exist. Existing portal capabilities include linked records, assignments, attendance, results, schedules, receipts, and AI surfaces. Education communications include announcements, email/SMS outbox/preferences, in-app notifications, meetings, support/complaints, and help/support routes. Verify relationship claim/relink edge cases and live provider delivery. |
| Documents, audit, and student welfare | Education documents and audit/activity surfaces, sensitive student/staff document permissions, discipline, meetings, and support workflows exist. Retention, redaction, support service levels, and sensitive-record access auditing need verification. Discipline remains distinct from safeguarding case management. |
| Integrations, AI, and reporting | Google Classroom, guardian Paystack, configured email/SMS, Gemini-backed AI routes, dashboards, aggregate RPCs, and CSV/report surfaces exist. Integrations are configuration- and migration-dependent; verify provider behavior and AI permission boundaries in a staged environment. |
| Offline | Shared PWA/offline settings or route foundations exist, but the Education Offline Center states that Education data entry and synchronization are not enabled. Do not treat shared offline configuration as Education offline capability. |

## Module-by-module gap assessment

| Phase | Capability | Current state found | Gap / safe scope | Dependencies and reuse |
| --- | --- | --- | --- | --- |
| 1 | Education procurement and supplier workflow | **In progress / reuse.** ERP purchasing, suppliers, purchases, returns, inventory, and shared approvals exist. Education-specific request, receipt, invoice, payment-allocation, and supplier directory source changes are drafted. | Validate and complete the migration and app workflows; test campus authorization, separation of duties, invoice correction, payment idempotency, and shared ledger integration before deployment. No duplicate supplier, purchase, stock, payable, or accounting ledger should be introduced. | Shared suppliers, products, locations, purchasing, inventory, bank transactions, accounting, Education approvals, and campus permissions. |
| 2 | Visitor management and campus security | **Missing in inspected Education surface.** | No dedicated visitor pre-registration, check-in/out, host approval, badge, visitor log, or authorized student pickup workflow was identified. Confirm any shared visitor/security product first. | Campus/location records, staff/student/guardian identities, permissions, audit trail, document retention, and notification services. |
| 3 | Parent/family portal | **In progress / existing portal extended.** Guardian, student, and teacher portals and the core family integrations already exist. This slice defaults to one server-validated linked child and scopes child-specific follow-up data. | Complete selected-child RPC/data minimization; add explicit financial and other relationship-level access rules; assess forms/consents, parent-teacher messaging, meeting cancellation, transport/health views, and account activity. Verify account claim/relink and privacy boundaries. | Existing guardian/student/teacher relationships, student profile, results, attendance, Finance, timetable, assignments, meetings, notifications, email/SMS, and payment integration. |
| 4 | Facilities and maintenance | **Partial / shared assets.** Shared ERP asset, purchase, and inventory functionality exists. | No full Education facilities maintenance request/work-order, inspection, preventive schedule, or campus-room service lifecycle was established. Integrate with shared assets and purchasing rather than duplicating them. | Campus/building/room identity, shared assets, inventory, procurement, accounting, staff assignments, approvals, and audit. |
| 5 | Curriculum and lesson planning | **Partial.** Education has academic years/terms, classes, subjects, class-subject/lead-teacher assignments, timetables, classrooms, curriculum, and lesson-planning/logbook surfaces. | Confirm learning outcomes, scheme-of-work progression, lesson-plan review, coverage tracking, room integration, timetable conflict handling, and resource linking end to end. Build on existing subject/class/timetable records. | Classes/sections, subject catalog, teachers, academic year/term, timetable, documents/library, and assessment. |
| 6 | Transport and fleet | **Partial.** Education transport supports vehicles, routes, student assignments, campus filtering, and summary reporting. | Confirm gaps such as driver/assistant records, trip operations, inspections, maintenance, fuel, incident handling, route notifications, and transport billing. Extend, do not replace, existing transport assignments. | Existing vehicle/route/student/campus records, staff identity, facilities/maintenance, guardian portal, notifications, inventory, and Finance. |
| 7 | School clinic and health operations | **Partial / sensitive data.** The student profile includes a Health area, and Education has sensitive-document categories and separate medical-document permission checks. | A complete clinic visit, triage, treatment, medication, referral, stock/dispensing, and guardian-consent workflow was not established. Treat medical data as restricted; verify least privilege, access audit, retention, and RLS before adding clinical records. | Existing student/guardian identity, medical-document permissions/storage, staff, consent, audit, notifications, and shared inventory where needed. |
| 8 | Canteen and meal management | **Missing in inspected Education surface.** Restaurant functionality exists in the wider ERP but is not evidence of an Education meal workflow. | Validate the Restaurant/shared POS boundary. If school meal plans, student entitlements, dietary/allergen controls, and campus serving are absent, implement them as an Education integration—not a parallel stock or sales ledger. | Shared purchasing, inventory, POS/accounting if appropriate, student identity, guardian preferences/consent, and campus operations. |
| 9 | Student safeguarding and welfare | **Partial / sensitive.** Education has discipline incident workflows and student-profile Behaviour/Health areas. | Discipline is not equivalent to confidential safeguarding case management. Verify restricted case access, referral/escalation, action plans, chronology, mandated reporting, retention, and sensitive-access audit before expansion. | Existing student identity, discipline, staff, consent, secure documents, notification/escalation, strict case permissions, and audit. |
| 10 | Question bank and online assessment | **Partial.** Education has examinations, result entry/publication, grade bands, report cards, and component/weighted assessment data. | A reusable tagged question bank, paper builder, secure online test delivery, timing/submission, review, and exam integrity controls were not established. Extend existing examinations/results rather than building another gradebook. | Phase 5 curriculum/subjects, Phase 11 assessment configuration, student/class enrollment, identity, document/content storage, and results. |
| 11 | Ghana education configuration | **Partial.** Institution type/settings, academic years/terms, grade-band configuration, results, promotion, and report-card surfaces exist. | Verify Ghana-specific curriculum, grading/positioning, promotion, BECE/WASSCE, school calendars, identifiers, and statutory reporting. Keep country-specific rules configurable and avoid hard-coding them into core grade logic. | Institution settings, academic calendar, curriculum, assessment/results, student lifecycle, promotion, reports/templates, and localization. |
| 12 | Payments and communications | **Partial / integrated.** Education fee structures, billing/collections, receipts, corrections/refunds, accounting mappings, guardian Paystack checkout, announcement email/SMS preferences/outbox, and in-app notifications exist. | Confirm provider coverage, reconciliation/refunds, delivery retries, consent and opt-out, receipts, and operational monitoring. Enrollment billing currently uses queued requests and Finance preview/review/post controls; automatic background preview generation is not established by this assessment and must not bypass Finance approval/posting. | Shared Finance/accounting, fee structures/charges, guardian accounts, payment providers, notification preferences, messaging providers, and consent. |
| 13 | Education AI | **Partial / shared AI.** Gemini-backed AI integration and Education AI routes/guardian AI surfaces exist. | Define which Education-specific, permission-scoped, read-only tools are needed. Do not expose sensitive student, health, safeguarding, finance, or staff data without explicit authorization, minimization, audit, and retention controls. | Stable Education records, server-side permissions and campus scopes, consent/privacy policy, AI usage limits, audit, and human review. |
| 14 | Workflow automation | **Partial / shared workflow pieces.** Approvals, notifications, fee billing stages, and other state-based workflows exist. | A general school-configurable trigger/condition/action automation engine was not established. Identify durable workers, scheduler ownership, retries, idempotency, observability, and approval boundaries before automating actions. | Stable module state machines, shared approvals/notifications, authenticated job runner/outbox, provider configuration, idempotency, and audit. |
| 15 | Offline operations | **Missing for Education data entry.** Shared PWA/offline settings exist, but the Education Offline Center explicitly says Education data entry and synchronization are not enabled. | No offline Education write/sync capability should be assumed. Define allowed data, device/session protection, queued actions, conflict resolution, duplicate prevention, revocation, and sync audit before implementation. | Stable APIs/workflows, campus authorization, offline-safe identifiers, conflict strategy, encryption, sync worker, and audit. |
| 16 | Import and migration | **Partial.** Education has import surfaces for selected records and the platform has data import utilities. | Confirm supported entities and limits. A production-grade migration path needs mapping, validation previews, duplicate detection, idempotent jobs, error reports, reconciliation, and safe rollback/compensation. Do not overwrite existing records by default. | Stable schemas and unique identifiers, existing Student/Staff/Class/Finance data, validation rules, storage, permissions, audit, and backup/recovery. |
| 17 | Audit, compliance, and templates | **Partial / shared.** Shared audit and document capabilities exist; Education has document management, sensitive-document permissions, report cards, receipts, and operational records. | Verify immutable and complete audit coverage, sensitive-record access logging, consent/retention/export workflows, legal-hold requirements, template governance, and cross-campus reporting. These controls are prerequisites for sensitive phases, not merely a final polish phase. | Shared audit, document storage, permissions, consent, retention, reporting, templates, and organization/campus settings. |

## Dependency map

### Cross-cutting prerequisites

Every phase depends on:

1. Existing organization membership, product entitlement, role permissions,
   campus scopes, RLS, and shared user identity.
2. One authoritative record for each student, guardian, staff member, campus,
   class, finance transaction, supplier, and inventory item.
3. Explicit data classification, retention, consent, and audit rules for
   sensitive student, health, discipline, and safeguarding information.
4. Additive migrations, scoped server actions/RPCs, tenant/campus-isolation
   tests, and an approved migration/deployment process.
5. Reuse of the existing UI, errors, loading-state, notification, document,
   approval, and provider-integration conventions.

### Phase dependencies

- **1 Procurement** → shared suppliers, purchasing, inventory, approvals, and
  accounting.
- **2 Visitors** → campus locations, staff/student/guardian identity,
  permissions, audit, retention, and notification.
- **3 Family portal** → verified guardian links plus current student,
  attendance, result, fee, timetable, assignment, meeting, and communication
  records.
- **4 Facilities** → campus/room identifiers, shared assets, procurement,
  inventory, accounting, approvals, and staff assignment.
- **5 Curriculum** → existing classes, terms, subject catalog, teacher
  assignments, timetable, library/documents, and results.
- **6 Transport** → existing vehicles, routes, student assignments, campus
  scopes, staff/driver identity, maintenance, guardian communications, and
  optional Finance integration.
- **7 Clinic** → student/guardian identity, medical consent, restricted
  permissions, secure documents, auditable access, staff, notifications, and
  optional inventory.
- **8 Canteen** → shared purchasing/inventory/POS and accounting boundaries,
  student entitlements, dietary/allergen data, and campus operations.
- **9 Safeguarding** → student identity, discipline and welfare context,
  restricted case permissions, referrals, confidential documents, escalation,
  retention, and sensitive-access audit.
- **10 Online assessment** → curriculum/subjects, academic calendar, existing
  examination/results/gradebook, enrollment, content storage, and identity.
- **11 Ghana configuration** → institution settings, calendar, curriculum,
  grading, results, promotion, and templates. Resolve local configuration
  before hardening assessment behaviors.
- **12 Payments/communications** → existing Finance and fee engine, guardian
  identity, provider configuration, consent, reconciliation, and delivery
  monitoring.
- **13 AI** → stable data contracts, least-privilege permission checks,
  privacy/consent rules, logging, rate limits, and human review.
- **14 Automation** → stable state machines, durable scheduler/outbox, secure
  worker authentication, idempotency, retry semantics, audit, and approval
  boundaries.
- **15 Offline** → stable APIs and workflows, device security, offline-safe
  identifiers, conflict rules, duplicate prevention, revocation, and sync
  audit.
- **16 Import/migration** → stable schemas, identifiers, validation rules,
  mapping, dry-run previews, idempotency, reconciliation, and recovery.
- **17 Audit/compliance/templates** → shared permissions, documents, consent,
  retention, reporting, and organization/campus settings. Implement the
  minimum sensitive-access audit controls before Phases 7 and 9, then complete
  the broader cross-module audit/template work in Phase 17.

## Safest recommended implementation sequence

The phase numbers below preserve the master prompt’s identifiers; ordering is
dependency-driven and can differ from numeric order.

1. **Keep Phase 0 as the gate.** Before code changes, verify the live migration
   baseline, authoritative records, product/permission mapping, and RLS for
   the target organization/campuses. No production migration is part of Phase 0.
2. **Freeze shared access and identity contracts.** Confirm organization,
   campus, product-entitlement, student, guardian, staff, class, and portal
   identity relationships; verify the migration/RLS baseline.
3. **Phase 1 — procurement.** Map shared purchasing/inventory/accounting first;
   add only missing requisition, approval, receiving, and Education reporting
   steps.
4. **Stabilize fee and accounting flows.** Verify fee structures, enrollment
   billing requests, charge posting, journal mappings, accounting periods,
   payments, refunds, and payroll links before adding automation or payment
   integrations.
5. **Phases 5 and 11 — curriculum and local configuration.** Confirm the
   existing subject/term/teacher/timetable model, then add configurable
   curriculum and country-specific rules without hard-coded regional logic.
6. **Phase 10 — online assessment.** Extend the existing examination,
   component scoring, grading, and published-result pipeline.
7. **Phases 3 and 12 — family portal, payments, and communications.** Close
   guardian self-service gaps while preserving verified child links, Finance
   approval/posting, payment reconciliation, consent, and opt-out.
8. **Phases 2, 4, and 6 — visitor, facilities, and transport extensions.**
   Reuse campuses, assets, purchasing, staff, vehicles, routes, and existing
   student assignments.
9. **Security gate for sensitive records.** Prove least-privilege permissions,
   RLS, consent, retention, incident response, and auditable access to
   restricted documents and records.
10. **Phases 9 and 7 — safeguarding and clinic.** Design safeguarding controls
   before expanding clinical workflows. Do not launch either phase until the
   security gate is met; keep clinical and safeguarding access separately
   permissioned.
11. **Phase 8 — canteen.** Proceed only after procurement/inventory ownership,
   student entitlements, dietary restrictions, and payment/accounting
   boundaries are agreed.
12. **Phase 14 — workflow automation.** Automate only stable, audited states;
    retain explicit human approval for financial posting and sensitive
    decisions.
13. **Phase 16 — imports.** Stabilize schemas and validation first; begin with
    dry-run previews, deduplication, idempotency, and reconciliation.
14. **Phase 15 — offline operations.** Defer until sync conflicts, device
    security, authorization rechecks, and queued-action idempotency are
    designed and tested.
15. **Phase 13 — AI.** Add only after the underlying data permissions,
    privacy policy, audit, and supported read-only tools are stable.
16. **Phase 17 — complete audit/compliance/templates.** Continue its minimum
    sensitive-access controls as an earlier release gate, then deliver
    organization-wide coverage, retention/export, compliance reporting, and
    governed templates.

## Release and verification gates for later phases

Before any phase is marked complete:

- Test a user with no access, an organization-scoped user, a single-campus
  user, and a multi-campus user; verify organization and campus isolation for
  reads, writes, exports, storage, server actions, RPCs, and workers.
- Test direct URL/API/action access independently of menu visibility.
- Verify RLS and storage policies in a non-production Supabase environment;
  do not rely solely on UI filtering.
- Add focused unit and integration tests for new behavior, then run the
  applicable project type-check, lint, test, and build commands.
- Verify new migrations against the actual migration baseline, test upgrade
  and rollback/compensation plans, and document deployment order.
- Verify providers with test credentials and ensure consent, failure status,
  retries, reconciliation, and user-facing errors are observable.
- For sensitive records, test denied access and audit events for both allowed
  and denied access; verify retention and export behavior.
- Confirm shared record ownership and duplicate prevention before importing
  or syncing data.

## Open verification items before implementation

1. Confirm which Education migrations are applied in each target environment
   and whether generated database types match the live schema.
2. Inventory any shared Hostel, Visitor/Security, Facilities, Transport, and
   Canteen/POS capabilities by their actual product routes, tables, and
   permissions before finalizing integration boundaries.
3. Confirm whether Education staff records are synchronized to the central HR
   employee record and identify the authoritative staff key.
4. Inspect the RLS/storage policies for every sensitive Education table and
   bucket, including incident, health, document, payment, and import data.
5. Establish the legal/privacy requirements, data retention periods, consent
   ownership, and emergency access policy for the target region.
6. Confirm payment provider, message provider, scheduler/worker ownership,
   expected volumes, offline devices, and migration source formats with the
   deploying organization.

## Evidence references

- Organization and membership context: `src/lib/organizations/current.ts`
- Server-side RBAC, product access, and tab permissions:
  `src/lib/rbac/permissions.ts`
- Education campus scope and shared location mapping:
  `src/lib/education/access.ts`
- Product route and entitlement integration conventions:
  `src/lib/product-app-routes.ts`, `src/lib/product-entitlement-routes.ts`,
  and `docs/product-integration.md`
- Core Education campus, member-scope, academic, student, staff, and class
  schema: `supabase/migrations/20261111101000_think_education_core.sql`
- Student 360 and permission-gated profile sections:
  `src/app/(dashboard)/education/students/[studentId]/page.tsx` and
  `src/app/(dashboard)/education/students/[studentId]/student-profile-view.tsx`
- Curriculum and class-subject assignments:
  `src/app/(dashboard)/education/academics/curriculum/page.tsx`
- Guardian portal: `src/app/education-portal/page.tsx` and
  `src/lib/education/guardian-portal.ts`
- Admissions: `src/app/(dashboard)/education/admissions/page.tsx`
- Fee billing and Finance review/posting:
  `src/app/(dashboard)/education/finance/billing/page.tsx`
- Grade-band configuration: `src/app/(dashboard)/education/grade-bands/page.tsx`
- Notifications and preferences:
  `src/app/(dashboard)/education/notifications/page.tsx`
- Education discipline, transport, and offline surfaces:
  `src/app/(dashboard)/education/discipline/page.tsx`,
  `src/app/(dashboard)/education/transport/page.tsx`,
  `src/app/(dashboard)/education/offline/page.tsx`, and
  `src/components/offline/offline-center.tsx`
- Existing Education modules include:
  `src/app/(dashboard)/education/attendance/`,
  `src/app/(dashboard)/education/examinations/`,
  `src/app/(dashboard)/education/results/`,
  `src/app/(dashboard)/education/accounting/`,
  `src/app/(dashboard)/education/staff/`,
  `src/app/(dashboard)/education/library/`,
  `src/app/(dashboard)/education/inventory/`,
  `src/app/(dashboard)/education/communication/`,
  `src/app/(dashboard)/education/meetings/`,
  `src/app/(dashboard)/education/support/`,
  `src/app/student-education-portal/`, and
  `src/app/teacher-education-portal/`
- Payment and messaging integration prerequisites:
  `docs/think-education-integrations.md`
- Technology, migration, and test conventions: `README.md` and `package.json`
