export type MemberRole = "owner" | "admin" | "manager" | "staff" | "viewer";
export type MemberStatus = "invited" | "active" | "suspended";
export type OrgPlan = "trial" | "starter" | "growth" | "enterprise";
export type InvoiceStatus = "draft" | "sent" | "paid" | "overdue" | "void";
export type BankAccountType = "cash" | "checking" | "savings" | "mobile_money" | "card" | "other";
export type BankTransactionType = "deposit" | "withdrawal";
export type TransferStatus = "pending" | "in_transit" | "received" | "completed" | "cancelled";
export type StockRequestStatus = "draft" | "pending_approval" | "approved" | "rejected" | "completed";
export type LocationType = "warehouse" | "branch" | "store" | "distribution_center" | "mobile_van";
export type SaleStatus = "completed" | "returned" | "cancelled";
export type PurchaseStatus = "draft" | "ordered" | "partially_received" | "received" | "cancelled";
export type SupplierStatus = "active" | "inactive" | "blacklisted";
export type PurchaseReturnStatus = "draft" | "submitted" | "approved" | "rejected";
export type ExpenseStatus = "pending_approval" | "approved" | "rejected";
export type ExpensePaymentStatus = "unpaid" | "paid";
export type ExpenseCategoryStatus = "active" | "inactive";
export type EmploymentType = "full_time" | "part_time" | "contract" | "intern";
export type ServiceJobStatus =
  | "received"
  | "inspection"
  | "awaiting_quotation"
  | "awaiting_customer_approval"
  | "approved"
  | "rejected"
  | "in_progress"
  | "awaiting_parts"
  | "quality_check"
  | "ready_for_collection"
  | "awaiting_payment"
  | "completed"
  | "closed"
  | "cancelled";
export type ServiceJobPriority = "low" | "normal" | "high" | "urgent";
export type ServiceAppointmentStatus = "scheduled" | "confirmed" | "completed" | "cancelled" | "no_show";
export type ServiceQuotationStatus = "draft" | "sent" | "approved" | "rejected" | "superseded" | "withdrawn";
export type ServiceWarrantyClaimStatus = "pending" | "covered" | "not_covered";
export type PayrollRunStatus = "draft" | "processing" | "completed" | "failed";
export type PayslipStatus = "pending" | "generated" | "archived";
export type PayrollApprovalStatus = "pending" | "approved" | "rejected";
export type AttendanceStatus = "present" | "absent" | "late" | "early_leave" | "on_leave";
export type LeaveStatus = "pending" | "approved" | "rejected";
export type HeldSaleKind = "hold" | "draft";
export type CustomerAccountRequirement = "optional" | "required" | "guest_only";
export type CustomerOrderStatus = "new" | "approved" | "picking" | "packing" | "delivery" | "completed" | "cancelled" | "returned" | "processing" | "reviewed";
export type OrderPaymentStatus = "paid" | "partial" | "unpaid";
export type OrderDeliveryStatus = "not_shipped" | "picking" | "packing" | "in_delivery" | "delivered";
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

type EducationDatabaseTable<Row, Required extends keyof Row = never> = {
  Row: Row;
  Insert: Omit<Partial<Row>, Required> & Pick<Row, Required>;
  Update: Partial<Row>;
  Relationships: [];
};

type EducationBranchScope = {
  org_id: string;
  user_id: string;
  scope_type: "organization" | "branch";
  branch_id: string | null;
  granted_by: string | null;
  created_at: string;
};
type EducationProcurementRequest = {
  id: string;
  org_id: string;
  branch_id: string;
  request_number: number;
  supplier_id: string;
  title: string;
  justification: string;
  needed_by: string | null;
  status: "draft" | "pending_approval" | "approved" | "rejected" | "converted" | "cancelled";
  requested_by: string;
  submitted_at: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  review_note: string | null;
  purchase_id: string | null;
  created_at: string;
  updated_at: string;
};
type EducationProcurementRequestItem = {
  id: string;
  org_id: string;
  request_id: string;
  product_id: string;
  description: string;
  quantity: number;
  unit: string;
  estimated_unit_price: number;
  created_at: string;
};
type EducationProcurementGoodsReceipt = {
  id: string;
  org_id: string;
  branch_id: string;
  purchase_id: string;
  receipt_number: number;
  delivery_reference: string | null;
  notes: string | null;
  received_by: string;
  received_at: string;
};
type EducationProcurementGoodsReceiptItem = {
  id: string;
  org_id: string;
  receipt_id: string;
  purchase_item_id: string;
  product_id: string;
  quantity_received: number;
  notes: string | null;
  created_at: string;
};
type EducationProcurementSupplierInvoice = {
  id: string;
  org_id: string;
  branch_id: string;
  purchase_id: string;
  supplier_id: string;
  invoice_number: string;
  invoice_date: string;
  due_date: string | null;
  subtotal: number;
  tax_amount: number;
  discount_amount: number;
  shipping_amount: number;
  total: number;
  status: "pending_review" | "disputed" | "approved" | "rejected" | "partially_paid" | "paid" | "voided";
  match_status: "pending" | "matched" | "quantity_mismatch" | "price_mismatch" | "totals_mismatch" | "unreceived_goods";
  notes: string | null;
  recorded_by: string;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
};
type EducationProcurementSupplierInvoiceItem = {
  id: string;
  org_id: string;
  invoice_id: string;
  purchase_item_id: string;
  product_id: string;
  quantity: number;
  unit_price: number;
  line_total: number;
  created_at: string;
};
type EducationProcurementSupplierInvoicePayment = {
  id: string;
  org_id: string;
  invoice_id: string;
  purchase_id: string;
  request_key: string;
  amount: number;
  bank_account_id: string;
  bank_transaction_id: string;
  journal_id: string | null;
  recorded_by: string;
  paid_at: string;
};
type EducationInstitutionSettings = {
  org_id: string;
  institution_name: string;
  institution_code: string;
  institution_type: "basic" | "primary" | "junior_high" | "senior_high" | "college" | "university" | "technical_vocational" | "training" | "multi_level" | "other";
  institution_logo_url: string | null;
  terminology: Json;
  settings: Json;
  updated_by: string | null;
  created_at: string;
  updated_at: string;
};
type EducationPortalLink = {
  org_id: string;
  portal_type: "student" | "family" | "staff";
  portal_path: string;
  created_at: string;
  updated_at: string;
};
type EducationCampus = {
  org_id: string;
  branch_id: string;
  administrator_user_id: string | null;
  status: "active" | "inactive" | "archived";
  created_at: string;
  updated_at: string;
};
type EducationSecurityVisitor = {
  id: string;
  org_id: string;
  created_branch_id: string;
  visitor_reference: string;
  first_name: string;
  last_name: string;
  visitor_category: string;
  phone: string | null;
  email: string | null;
  organization_name: string | null;
  identification_type: string | null;
  identification_reference_masked: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};
type EducationSecurityVisit = {
  id: string;
  org_id: string;
  branch_id: string;
  visitor_id: string;
  supplier_id: string | null;
  visitor_category: string;
  visit_purpose: string;
  host_staff_id: string | null;
  host_name: string | null;
  department: string | null;
  destination: string | null;
  expected_arrival_at: string;
  expected_departure_at: string | null;
  status: string;
  approval_required: boolean;
  checked_in_at: string | null;
  checked_in_by: string | null;
  checked_out_at: string | null;
  checked_out_by: string | null;
  checkout_explanation: string | null;
  badge_token_hash: string | null;
  badge_returned: boolean | null;
  exit_location: string | null;
  contractor_company: string | null;
  work_description: string | null;
  work_area: string | null;
  equipment_notes: string | null;
  work_permit_reference: string | null;
  safety_induction_confirmed: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};
type EducationSecurityVisitApproval = {
  id: string;
  org_id: string;
  branch_id: string;
  visit_id: string;
  decision: string;
  comments: string | null;
  decided_by: string;
  decided_at: string;
  previous_status: string;
  new_status: string;
};
type EducationSecurityVisitEvent = {
  id: string;
  org_id: string;
  branch_id: string;
  visit_id: string;
  event_type: string;
  previous_status: string | null;
  new_status: string | null;
  details: Json;
  actor_id: string | null;
  occurred_at: string;
};
type EducationSecurityPickupAuthorization = {
  id: string;
  org_id: string;
  branch_id: string;
  student_id: string;
  guardian_relationship_id: string | null;
  authorized_person_name: string;
  relationship_to_student: string;
  contact_phone: string | null;
  identification_reference_masked: string | null;
  status: string;
  valid_from: string;
  valid_until: string | null;
  authorization_notes: string | null;
  authorized_by: string;
  revoked_by: string | null;
  revoked_at: string | null;
  created_at: string;
  updated_at: string;
};
type EducationSecurityPickupEvent = {
  id: string;
  org_id: string;
  branch_id: string;
  student_id: string;
  authorization_id: string | null;
  pickup_person_name: string;
  verification_outcome: string;
  approval_status: string;
  identity_checked: boolean;
  verification_reference_masked: string | null;
  notes: string | null;
  emergency_approver_id: string | null;
  recorded_by: string;
  idempotency_key: string;
  occurred_at: string;
};
type EducationSecurityIncident = {
  id: string;
  org_id: string;
  branch_id: string;
  incident_reference: string;
  category: string;
  location: string | null;
  occurred_at: string;
  reported_by: string;
  people_involved: Json;
  description: string;
  immediate_action: string | null;
  witness_information: string | null;
  severity: string;
  status: string;
  assigned_investigator_id: string | null;
  resolution_summary: string | null;
  resolved_at: string | null;
  closed_at: string | null;
  created_at: string;
  updated_at: string;
};
type EducationSecurityIncidentHistory = {
  id: string;
  org_id: string;
  branch_id: string;
  incident_id: string;
  event_type: string;
  previous_status: string | null;
  new_status: string | null;
  note: string;
  actor_id: string | null;
  occurred_at: string;
};
type EducationSecurityRestriction = {
  id: string;
  org_id: string;
  branch_id: string;
  restriction_reference: string;
  person_name: string;
  identification_reference_masked: string | null;
  authorized_classification: string;
  effective_on: string;
  review_on: string;
  status: string;
  decision_maker_id: string;
  supporting_document_id: string | null;
  decision_note: string;
  revoked_by: string | null;
  revoked_at: string | null;
  created_at: string;
  updated_at: string;
};
type EducationSecurityRestrictionHistory = {
  id: string;
  org_id: string;
  branch_id: string;
  restriction_id: string;
  event_type: string;
  note: string;
  actor_id: string | null;
  occurred_at: string;
};
type EducationSecuritySetting = {
  org_id: string;
  branch_id: string;
  visitor_category: string;
  destination: string;
  approval_required: boolean;
  updated_by: string | null;
  updated_at: string;
};
type EducationSecurityMusterEvent = {
  id: string;
  org_id: string;
  branch_id: string;
  visit_id: string;
  muster_status: string;
  muster_location: string | null;
  recorded_by: string;
  recorded_at: string;
  notes: string | null;
};
type EducationSecurityNotification = {
  id: string;
  org_id: string;
  branch_id: string;
  event_id: string;
  notification_type: "visitor" | "pickup" | "incident" | "restricted" | "muster";
  title: string;
  created_at: string;
};
type EducationGoogleClassroomConnection = {
  org_id: string;
  refresh_token_ciphertext: string;
  granted_scopes: string[];
  connected_by: string | null;
  created_at: string;
  updated_at: string;
};
type EducationGoogleClassroomOAuthState = {
  state_hash: string;
  org_id: string;
  user_id: string;
  expires_at: string;
  created_at: string;
};
type EducationGoogleClassroomMapping = {
  id: string;
  org_id: string;
  google_course_id: string;
  class_id: string;
  branch_id: string;
  academic_year_id: string;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};
type EducationGoogleClassroomAuditEvent = {
  id: string;
  org_id: string;
  actor_id: string | null;
  action: "oauth_started" | "connected" | "disconnected" | "courses_listed" | "course_mapped" | "roster_previewed" | "roster_imported";
  metadata: Json;
  created_at: string;
};
type EducationAcademicYear = {
  id: string;
  org_id: string;
  name: string;
  starts_on: string;
  ends_on: string;
  is_current: boolean;
  status: "planned" | "active" | "completed" | "archived";
  created_by: string | null;
  updated_by: string | null;
  created_at: string;
  updated_at: string;
};
type EducationSubject = {
  id: string;
  org_id: string;
  name: string;
  status: "active" | "inactive";
  created_by: string | null;
  created_at: string;
  updated_at: string;
};
type EducationClassSubject = {
  id: string;
  org_id: string;
  branch_id: string;
  class_id: string;
  subject_id: string;
  lead_staff_id: string | null;
  status: "active" | "inactive";
  created_by: string | null;
  created_at: string;
  updated_at: string;
};
type EducationGradeBand = {
  id: string;
  org_id: string;
  label: string;
  minimum_percentage: number;
  created_by: string | null;
  updated_by: string | null;
  created_at: string;
  updated_at: string;
};
type EducationAcademicTerm = {
  id: string;
  org_id: string;
  academic_year_id: string;
  name: string;
  starts_on: string;
  ends_on: string;
  sequence_number: number;
  status: "planned" | "active" | "completed" | "archived";
  created_at: string;
};
type EducationDepartment = {
  id: string;
  org_id: string;
  branch_id: string | null;
  name: string;
  department_type: "academic" | "administrative" | "support";
  is_active: boolean;
  created_at: string;
};
type EducationStudent = {
  id: string;
  org_id: string;
  branch_id: string;
  user_id: string | null;
  student_number: string;
  first_name: string;
  last_name: string;
  other_names: string | null;
  email: string | null;
  phone: string | null;
  photo_path: string | null;
  date_of_birth: string | null;
  gender: string | null;
  nationality: string | null;
  home_address: string | null;
  status: "active" | "on_hold" | "graduated" | "transferred" | "withdrawn" | "archived";
  created_by: string | null;
  created_at: string;
  updated_at: string;
};
type EducationAssignment = {
  id: string;
  org_id: string;
  class_id: string;
  title: string;
  description: string;
  due_on: string;
  max_score: number;
  status: "draft" | "published" | "archived";
  created_by: string;
  created_at: string;
  updated_at: string;
};
type EducationAssignmentTarget = {
  org_id: string;
  assignment_id: string;
  student_id: string;
  created_at: string;
};
type EducationAssignmentSubmission = {
  id: string;
  org_id: string;
  assignment_id: string;
  student_id: string;
  submission_text: string;
  submitted_at: string;
  score: number | null;
  feedback: string | null;
  graded_by: string | null;
  graded_at: string | null;
  revision_requested_at: string | null;
  revision_requested_by: string | null;
  revision_request_note: string | null;
  updated_at: string;
};
type EducationAssignmentAttachment = {
  id: string;
  org_id: string;
  assignment_id: string;
  submission_id: string | null;
  kind: "assignment" | "submission";
  file_name: string;
  content_type: string;
  file_size: number;
  storage_path: string;
  uploaded_by: string;
  created_at: string;
};
type EducationGuardian = {
  id: string;
  org_id: string;
  user_id: string | null;
  first_name: string;
  last_name: string;
  email: string | null;
  phone: string | null;
  status: "active" | "inactive";
  created_by: string | null;
  created_at: string;
  updated_at: string;
};
type EducationStudentGuardian = {
  id: string;
  org_id: string;
  branch_id: string;
  student_id: string;
  guardian_id: string;
  relationship: string;
  is_primary: boolean;
  status: "pending" | "verified" | "rejected" | "revoked";
  verified_by: string | null;
  verified_at: string | null;
  created_by: string | null;
  created_at: string;
};
type EducationStudentConsentEvent = {
  id: string;
  org_id: string;
  branch_id: string;
  student_id: string;
  consent_type: string;
  disclosure_version: string;
  decision: "granted" | "denied" | "withdrawn";
  signer_name: string;
  signer_relationship: string;
  evidence_note: string | null;
  recorded_by: string;
  recorded_at: string;
};
type EducationExpense = {
  id: string;
  org_id: string;
  branch_id: string;
  request_id: string | null;
  expense_number: number;
  category: string;
  vendor: string | null;
  description: string;
  amount: number;
  expense_date: string;
  reference: string | null;
  status: "pending_approval" | "approved" | "rejected";
  payment_status: "unpaid" | "paid";
  payment_method: string | null;
  paid_on: string | null;
  rejection_reason: string | null;
  created_by: string;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
};
type EducationLibraryBook = {
  id: string;
  org_id: string;
  branch_id: string;
  isbn: string | null;
  title: string;
  author: string;
  publisher: string | null;
  category: string;
  publication_year: number | null;
  status: "active" | "archived";
  created_by: string;
  created_at: string;
  updated_at: string;
};
type EducationLibraryCopy = {
  id: string;
  org_id: string;
  branch_id: string;
  book_id: string;
  copy_number: string;
  status: "available" | "maintenance" | "withdrawn";
  created_at: string;
  updated_at: string;
};
type EducationLibraryLoan = {
  id: string;
  org_id: string;
  branch_id: string;
  copy_id: string;
  student_id: string;
  loaned_on: string;
  due_on: string;
  returned_on: string | null;
  renewal_count: number;
  issued_by: string;
  returned_by: string | null;
  created_at: string;
  updated_at: string;
};
type EducationTransportVehicle = {
  id: string;
  org_id: string;
  branch_id: string;
  registration_number: string;
  make_model: string;
  capacity: number;
  status: "active" | "maintenance" | "retired";
  created_by: string;
  created_at: string;
  updated_at: string;
};
type EducationTransportRoute = {
  id: string;
  org_id: string;
  branch_id: string;
  vehicle_id: string;
  name: string;
  driver_name: string;
  driver_phone: string | null;
  stops: string[];
  status: "active" | "paused" | "retired";
  created_by: string;
  created_at: string;
  updated_at: string;
};
type EducationTransportAssignment = {
  id: string;
  org_id: string;
  branch_id: string;
  route_id: string;
  student_id: string;
  pickup_stop: string;
  dropoff_stop: string;
  starts_on: string;
  ends_on: string | null;
  status: "active" | "ended";
  created_by: string;
  ended_by: string | null;
  created_at: string;
  updated_at: string;
};
type EducationInventoryItem = {
  id: string;
  org_id: string;
  branch_id: string;
  sku: string;
  name: string;
  category: string;
  unit: string;
  quantity_on_hand: number;
  reorder_level: number;
  status: "active" | "archived";
  created_by: string;
  created_at: string;
  updated_at: string;
};
type EducationInventoryMovement = {
  id: string;
  org_id: string;
  branch_id: string;
  item_id: string;
  movement_type: "opening" | "receipt" | "issue" | "adjustment";
  quantity_change: number;
  quantity_after: number;
  reason: string;
  created_by: string;
  created_at: string;
};
type EducationAsset = {
  id: string;
  org_id: string;
  branch_id: string;
  asset_tag: string;
  name: string;
  category: string;
  serial_number: string | null;
  purchase_date: string | null;
  condition: "new" | "good" | "fair" | "poor";
  status: "available" | "assigned" | "maintenance" | "retired";
  created_by: string;
  created_at: string;
  updated_at: string;
};
type EducationAssetAssignment = {
  id: string;
  org_id: string;
  branch_id: string;
  asset_id: string;
  student_id: string | null;
  staff_id: string | null;
  assigned_on: string;
  returned_on: string | null;
  assigned_by: string;
  returned_by: string | null;
  created_at: string;
};
type EducationCommunication = {
  id: string;
  org_id: string;
  branch_id: string;
  title: string;
  body: string;
  audience: "all" | "guardians" | "students" | "staff";
  status: "draft" | "published" | "archived";
  created_by: string;
  published_by: string | null;
  published_at: string | null;
  created_at: string;
  updated_at: string;
};
type EducationDocument = {
  id: string;
  org_id: string;
  branch_id: string;
  student_id: string | null;
  staff_id: string | null;
  admission_id: string | null;
  title: string;
  category: "student_record" | "admission" | "medical" | "finance" | "staff" | "institutional" | "other";
  file_name: string;
  content_type: string;
  file_size: number;
  storage_path: string;
  retention_until: string | null;
  status: "active" | "archived";
  verification_status: "not_required" | "pending" | "verified" | "rejected";
  verification_note: string | null;
  verified_by: string | null;
  verified_at: string | null;
  uploaded_by: string;
  created_at: string;
  updated_at: string;
};
type EducationNotification = {
  id: string;
  org_id: string;
  branch_id: string;
  user_id: string;
  notification_type: "announcement" | "attendance" | "results" | "fees" | "admissions" | "transport" | "assignment";
  title: string;
  message: string;
  announcement_id: string | null;
  assignment_id: string | null;
  assignment_event_key: string | null;
  delivery_status: "delivered" | "read";
  read_at: string | null;
  created_at: string;
};
type EducationNotificationPreference = {
  org_id: string;
  user_id: string;
  notification_type: "announcement" | "attendance" | "results" | "fees" | "admissions" | "transport" | "assignment";
  in_app_enabled: boolean;
  email_enabled: boolean;
  sms_enabled: boolean;
  updated_at: string;
};
type EducationAnnouncementDelivery = {
  id: string;
  org_id: string;
  branch_id: string;
  announcement_id: string;
  recipient_user_id: string;
  channel: "email" | "sms";
  status: "pending" | "sending" | "sent" | "failed" | "unconfigured" | "skipped";
  provider: string | null;
  attempts: number;
  last_error: string | null;
  claimed_by: string | null;
  sent_at: string | null;
  created_at: string;
  updated_at: string;
};
type EducationStaff = {
  id: string;
  org_id: string;
  branch_id: string;
  user_id: string | null;
  staff_number: string;
  first_name: string;
  last_name: string;
  other_names: string | null;
  email: string | null;
  phone: string | null;
  date_of_birth: string | null;
  address: string | null;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  photo_path: string | null;
  hrm_employee_id: string | null;
  staff_category: "teaching" | "non_teaching";
  department_id: string | null;
  job_title: string | null;
  status: "active" | "inactive" | "on_leave" | "suspended" | "archived";
  created_by: string | null;
  created_at: string;
  updated_at: string;
};
type EducationStaffLeaveRequest = {
  id: string;
  org_id: string;
  branch_id: string;
  staff_id: string;
  leave_type: "annual" | "sick" | "personal" | "maternity" | "paternity" | "unpaid" | "other";
  starts_on: string;
  ends_on: string;
  reason: string;
  status: "pending" | "approved" | "rejected" | "cancelled";
  requested_by: string;
  decided_by: string | null;
  decided_at: string | null;
  decision_note: string | null;
  created_at: string;
  updated_at: string;
};
type EducationStaffTransfer = {
  id: string;
  org_id: string;
  staff_id: string;
  source_branch_id: string;
  destination_branch_id: string;
  effective_on: string;
  reason: string;
  status: "pending" | "approved" | "rejected" | "completed";
  requested_by: string;
  reviewed_by: string | null;
  reviewed_at: string | null;
  review_note: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
};
type EducationStaffEmploymentRecord = {
  id: string;
  org_id: string;
  branch_id: string;
  staff_id: string;
  employment_type: "full_time" | "part_time" | "contract" | "temporary" | "casual";
  job_title: string;
  department_id: string | null;
  department_name: string | null;
  effective_on: string;
  reason: string;
  created_by: string;
  created_at: string;
};
type EducationStaffQualification = {
  id: string;
  org_id: string;
  branch_id: string;
  staff_id: string;
  qualification: string;
  institution: string | null;
  field_of_study: string | null;
  awarded_on: string | null;
  expires_on: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};
type EducationStaffContract = {
  id: string;
  org_id: string;
  branch_id: string;
  staff_id: string;
  contract_type: "permanent" | "fixed_term" | "temporary" | "casual" | "consultant";
  reference_number: string | null;
  position_title: string;
  start_on: string;
  end_on: string | null;
  status: "draft" | "active" | "completed" | "terminated";
  notes: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};
type EducationClass = {
  id: string;
  org_id: string;
  branch_id: string;
  academic_year_id: string;
  department_id: string | null;
  name: string;
  class_code: string | null;
  level_name: string | null;
  stream_name: string | null;
  room: string | null;
  curriculum_stage: string | null;
  medium: string | null;
  class_teacher_id: string | null;
  capacity: number | null;
  status: "active" | "inactive" | "archived";
  created_at: string;
  updated_at: string;
};
type EducationStudentEnrollment = {
  id: string;
  org_id: string;
  branch_id: string;
  student_id: string;
  class_id: string;
  academic_year_id: string;
  status: "active" | "completed" | "withdrawn" | "transferred";
  enrolled_on: string;
  ended_on: string | null;
  created_at: string;
};
type EducationFeeCharge = {
  id: string;
  org_id: string;
  branch_id: string;
  student_id: string;
  academic_year_id: string;
  schedule_id: string | null;
  structure_id: string | null;
  structure_item_id: string | null;
  fee_category_id: string | null;
  term_id: string | null;
  billing_period_key: string;
  gross_amount: number | null;
  discount_amount: number;
  proration_method: "none" | "days" | "weeks" | "months";
  invoice_snapshot: Json;
  description: string;
  amount: number;
  due_on: string | null;
  status: "open" | "void";
  created_by: string | null;
  created_at: string;
};
type EducationFeeCategory = {
  id: string;
  org_id: string;
  branch_id: string | null;
  code: string;
  name: string;
  description: string | null;
  classification: string;
  default_amount: number | null;
  currency_code: string;
  billing_frequency: "once_off" | "per_term" | "per_semester" | "per_academic_year" | "monthly" | "weekly" | "custom";
  fee_type: "compulsory" | "optional" | "conditional";
  refundable: boolean;
  tax_treatment: "none" | "exclusive" | "inclusive" | "exempt";
  tax_rate: number | null;
  income_account_id: string | null;
  default_due_days: number | null;
  proration_method: "none" | "days" | "weeks" | "months";
  is_active: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};
type EducationFeeStructure = {
  id: string;
  org_id: string;
  branch_id: string;
  class_id: string;
  academic_year_id: string;
  term_id: string | null;
  version: number;
  name: string;
  currency_code: string;
  effective_start: string;
  effective_end: string | null;
  status: "draft" | "pending_approval" | "approved" | "rejected" | "published" | "archived";
  supersedes_structure_id: string | null;
  approval_note: string | null;
  archive_reason: string | null;
  created_by: string | null;
  approved_by: string | null;
  approved_at: string | null;
  published_by: string | null;
  published_at: string | null;
  archived_by: string | null;
  archived_at: string | null;
  created_at: string;
  updated_at: string;
};
type EducationFeeStructureItem = {
  id: string;
  org_id: string;
  structure_id: string;
  item_number: number;
  fee_category_id: string;
  category_code_snapshot: string;
  category_name_snapshot: string;
  description: string;
  amount: number;
  billing_frequency: "once_off" | "per_term" | "per_semester" | "per_academic_year" | "monthly" | "weekly" | "custom";
  fee_type: "compulsory" | "optional" | "conditional";
  due_on: string | null;
  payment_deadline: string | null;
  proration_method: "none" | "days" | "weeks" | "months";
  refundable: boolean;
  income_account_id: string | null;
  eligibility_rule: Json;
  custom_schedule: Json;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};
type EducationFeeServiceSelection = {
  id: string;
  org_id: string;
  student_id: string;
  structure_item_id: string;
  is_selected: boolean;
  selected_by: string | null;
  selected_at: string;
  updated_at: string;
};
type EducationFeeConcession = {
  id: string;
  org_id: string;
  branch_id: string;
  student_id: string;
  fee_category_id: string | null;
  structure_item_id: string | null;
  discount_type: "fixed" | "percentage";
  discount_value: number;
  effective_start: string;
  effective_end: string | null;
  reason: string;
  status: "pending_approval" | "approved" | "rejected" | "cancelled";
  review_note: string | null;
  created_by: string | null;
  approved_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
};
type EducationFeeBillingBatch = {
  id: string;
  org_id: string;
  request_key: string;
  branch_id: string;
  class_id: string;
  academic_year_id: string;
  term_id: string | null;
  structure_id: string;
  student_id: string | null;
  source_enrollment_request_id: string | null;
  billing_frequency: EducationFeeStructureItem["billing_frequency"];
  billing_period_key: string;
  period_starts_on: string;
  period_ends_on: string;
  status: "previewed" | "approved" | "rejected" | "posted" | "cancelled";
  ready_count: number;
  excluded_count: number;
  gross_total: number;
  discount_total: number;
  net_total: number;
  review_note: string | null;
  created_by: string | null;
  approved_by: string | null;
  approved_at: string | null;
  posted_at: string | null;
  created_at: string;
  updated_at: string;
};
type EducationFeeEnrollmentBillingRequest = {
  id: string;
  org_id: string;
  enrollment_id: string;
  branch_id: string;
  student_id: string;
  class_id: string;
  academic_year_id: string;
  structure_id: string;
  status: "pending" | "previewed" | "completed";
  preview_batch_id: string | null;
  created_at: string;
  updated_at: string;
};
type EducationFeeBillingBatchItem = {
  id: string;
  org_id: string;
  batch_id: string;
  student_id: string;
  structure_item_id: string;
  concession_id: string | null;
  charge_id: string | null;
  item_status: "ready" | "excluded" | "already_billed" | "posted";
  exclusion_reason: string | null;
  original_amount: number;
  proration_factor: number;
  gross_amount: number;
  discount_amount: number;
  net_amount: number;
  due_on: string | null;
  invoice_snapshot: Json;
  created_at: string;
  updated_at: string;
};
type EducationFeePaymentPlan = {
  id: string;
  org_id: string;
  branch_id: string;
  charge_id: string;
  student_id: string;
  planned_amount: number;
  installment_count: number;
  interval_months: number;
  first_due_on: string;
  status: "active" | "cancelled";
  cancellation_reason: string | null;
  created_by: string | null;
  cancelled_by: string | null;
  cancelled_at: string | null;
  created_at: string;
  updated_at: string;
};
type EducationFeePaymentPlanInstallment = {
  id: string;
  org_id: string;
  plan_id: string;
  installment_number: number;
  due_on: string;
  amount: number;
  created_at: string;
};
type EducationFeeSchedule = {
  id: string;
  org_id: string;
  branch_id: string;
  class_id: string;
  academic_year_id: string;
  description: string;
  amount: number;
  due_on: string | null;
  status: "active" | "archived";
  created_by: string | null;
  created_at: string;
};
type EducationFeePayment = {
  id: string;
  org_id: string;
  charge_id: string;
  amount: number;
  payment_method: "cash" | "mobile_money" | "bank_transfer" | "card" | "cheque" | "other" | "paystack";
  reference: string | null;
  recorded_by: string | null;
  created_at: string;
};
type EducationGuardianFeePaymentAttempt = {
  id: string;
  reference: string;
  org_id: string;
  charge_id: string;
  student_id: string;
  guardian_id: string;
  user_id: string;
  amount: number;
  currency: string;
  payer_email: string;
  status: "pending" | "paid" | "failed" | "expired";
  expires_at: string;
  initialization_started_at: string | null;
  authorization_url: string | null;
  payment_id: string | null;
  created_at: string;
  updated_at: string;
};
type EducationAccountingAccount = {
  id: string;
  org_id: string;
  branch_id: string | null;
  code: string;
  name: string;
  account_type: "asset" | "liability" | "equity" | "income" | "expense";
  normal_balance: "debit" | "credit";
  parent_account_id: string | null;
  description: string | null;
  is_active: boolean;
  is_cash_account: boolean;
  cash_flow_activity: "operating" | "investing" | "financing" | null;
  bank_account_type: "cash" | "checking" | "savings" | "mobile_money" | "card" | "other";
  bank_account_number: string | null;
  bank_logo_path: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};
type EducationAccountingFiscalYear = {
  id: string;
  org_id: string;
  name: string;
  starts_on: string;
  ends_on: string;
  status: "open" | "closed";
  created_by: string | null;
  created_at: string;
  updated_at: string;
};
type EducationAccountingPeriod = {
  id: string;
  org_id: string;
  fiscal_year_id: string;
  name: string;
  sequence_number: number;
  starts_on: string;
  ends_on: string;
  status: "open" | "closed";
  closed_by: string | null;
  closed_at: string | null;
  created_at: string;
  updated_at: string;
};
type EducationAccountingJournal = {
  id: string;
  org_id: string;
  journal_number: number;
  branch_id: string | null;
  fiscal_year_id: string;
  period_id: string;
  entry_date: string;
  reference: string | null;
  description: string;
  source_module: "manual" | "fee_charge" | "fee_payment" | "fee_charge_void" | "expense_approved" | "expense_paid";
  source_record_id: string | null;
  status: "draft" | "posted";
  total_debit: number;
  total_credit: number;
  created_by: string | null;
  posted_by: string | null;
  posted_at: string | null;
  created_at: string;
  updated_at: string;
};
type EducationAccountingJournalLine = {
  id: string;
  org_id: string;
  journal_id: string;
  line_number: number;
  account_id: string;
  description: string | null;
  debit: number;
  credit: number;
  created_at: string;
};
type EducationAccountingSourceMapping = {
  id: string;
  org_id: string;
  branch_id: string;
  source_type: "fee_receivable" | "fee_income" | "expense_payable" | "payment_account" | "expense_category";
  source_key: string;
  account_id: string;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};
type EducationAccountingBankStatement = {
  id: string;
  org_id: string;
  branch_id: string;
  account_id: string;
  period_starts_on: string;
  period_ends_on: string;
  opening_balance: number;
  closing_balance: number;
  status: "open" | "reconciled";
  created_by: string | null;
  reconciled_by: string | null;
  reconciled_at: string | null;
  created_at: string;
};
type EducationAccountingBankStatementLine = {
  id: string;
  org_id: string;
  statement_id: string;
  transaction_date: string;
  reference: string | null;
  description: string;
  amount: number;
  matched_journal_line_id: string | null;
  matched_by: string | null;
  matched_at: string | null;
  created_at: string;
};
type EducationTimetableEntry = {
  id: string;
  org_id: string;
  branch_id: string;
  class_id: string;
  staff_id: string | null;
  academic_year_id: string;
  subject_id: string | null;
  subject_name: string;
  weekday: number;
  starts_at: string;
  ends_at: string;
  room: string | null;
  status: "active" | "cancelled";
  created_by: string | null;
  created_at: string;
  updated_at: string;
};
type EducationAdmission = {
  id: string;
  org_id: string;
  branch_id: string;
  application_number: string;
  applicant_first_name: string;
  applicant_last_name: string;
  applicant_other_names: string | null;
  applicant_email: string | null;
  applicant_phone: string | null;
  applicant_date_of_birth: string | null;
  applicant_gender: string | null;
  applicant_address: string | null;
  guardian_first_name: string | null;
  guardian_last_name: string | null;
  guardian_email: string | null;
  guardian_phone: string | null;
  guardian_relationship: string | null;
  requested_class_id: string | null;
  status: "pending" | "under_review" | "admitted" | "rejected" | "withdrawn" | "enrolled";
  applied_at: string;
  reviewed_by: string | null;
  reviewed_at: string | null;
  decision_note: string | null;
  enrolled_student_id: string | null;
  created_at: string;
};
type EducationAdmissionOffer = {
  id: string;
  org_id: string;
  branch_id: string;
  admission_id: string;
  offer_number: number;
  expires_on: string;
  terms: string;
  status: "offered" | "accepted" | "declined" | "expired" | "withdrawn";
  issued_by: string;
  issued_at: string;
  responded_at: string | null;
};
type EducationAttendance = {
  id: string;
  org_id: string;
  branch_id: string;
  class_id: string | null;
  student_id: string | null;
  staff_id: string | null;
  attendance_date: string;
  status: "present" | "absent" | "late" | "excused";
  note: string | null;
  recorded_by: string | null;
  created_at: string;
};
type EducationLessonAttendance = {
  id: string;
  org_id: string;
  branch_id: string;
  timetable_entry_id: string;
  student_id: string;
  attendance_date: string;
  status: "present" | "absent" | "late" | "excused";
  note: string | null;
  recorded_by: string | null;
  created_at: string;
  updated_at: string;
};
type EducationExamination = {
  id: string;
  org_id: string;
  branch_id: string;
  academic_year_id: string;
  term_id: string | null;
  name: string;
  examination_type: string;
  starts_at: string | null;
  ends_at: string | null;
  status: "draft" | "scheduled" | "in_progress" | "completed" | "results_pending" | "published" | "cancelled";
  created_by: string | null;
  created_at: string;
};
type EducationResult = {
  id: string;
  org_id: string;
  branch_id: string;
  examination_id: string;
  student_id: string;
  subject_id: string | null;
  subject_name: string;
  score: number;
  maximum_score: number;
  grade: string | null;
  grade_override: string | null;
  status: "draft" | "submitted" | "approved" | "published";
  entered_by: string | null;
  approved_by: string | null;
  created_at: string;
  updated_at: string;
};
type EducationAssessmentComponent = {
  id: string;
  org_id: string;
  branch_id: string;
  examination_id: string;
  subject_id: string;
  name: string;
  weight_percentage: number;
  maximum_score: number;
  created_by: string | null;
  created_at: string;
};
type EducationResultComponentScore = {
  id: string;
  org_id: string;
  branch_id: string;
  examination_id: string;
  subject_id: string;
  result_id: string;
  component_id: string;
  score: number;
  created_at: string;
};
type EducationStudentTransfer = {
  id: string;
  org_id: string;
  student_id: string;
  source_branch_id: string;
  destination_branch_id: string;
  effective_on: string;
  reason: string;
  status: "pending" | "approved" | "rejected" | "completed" | "cancelled";
  requested_by: string | null;
  approved_by: string | null;
  completed_at: string | null;
  created_at: string;
};

type AttendanceManagementTable<Row, RequiredInsert extends keyof Row> = {
  Row: Row;
  Insert: Pick<Row, RequiredInsert> & Partial<Omit<Row, RequiredInsert>>;
  Update: Partial<Row>;
  Relationships: [];
};

type AttendanceManagementSettings = {
  org_id: string;
  work_start_time: string;
  work_end_time: string;
  grace_period_minutes: number;
  late_threshold_minutes: number;
  standard_daily_hours: number;
  overtime_threshold_minutes: number;
  overtime_rate_multiplier: number;
  geofencing_enabled: boolean;
  gps_verification_required: boolean;
  notify_late_arrival: boolean;
  notify_absence: boolean;
  updated_by: string | null;
  updated_at: string;
};

type AttendanceShift = {
  id: string;
  org_id: string;
  name: string;
  starts_at: string;
  ends_at: string;
  working_days: number[];
  department: string | null;
  location_id: string | null;
  status: "active" | "inactive";
  created_by: string | null;
  created_at: string;
  updated_at: string;
};

type AttendanceShiftRotation = {
  id: string;
  org_id: string;
  name: string;
  location_id: string | null;
  shift_ids: string[];
  employee_ids: string[];
  start_date: string;
  weeks: number;
  created_by: string | null;
  created_at: string;
};

type AttendanceShiftAssignment = {
  id: string;
  org_id: string;
  shift_id: string;
  employee_id: string;
  location_id: string | null;
  assignment_date: string;
  assigned_by: string | null;
  created_at: string;
};

type AttendanceCorrectionRequest = {
  id: string;
  org_id: string;
  attendance_record_id: string | null;
  employee_id: string;
  location_id: string | null;
  work_date: string;
  original_check_in: string | null;
  requested_check_in: string | null;
  original_check_out: string | null;
  requested_check_out: string | null;
  reason: string;
  status: "pending" | "approved" | "rejected";
  requested_by: string;
  reviewed_by: string | null;
  reviewed_at: string | null;
  decision_note: string | null;
  created_at: string;
};

type AttendanceBreakPolicy = {
  id: string;
  org_id: string;
  name: string;
  duration_minutes: number;
  is_paid: boolean;
  applies_after_hours: number;
  is_active: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};

type AttendanceBreakSession = {
  id: string;
  org_id: string;
  employee_id: string;
  attendance_record_id: string | null;
  policy_id: string | null;
  location_id: string | null;
  started_at: string;
  ended_at: string | null;
  notes: string | null;
  created_by: string | null;
  created_at: string;
};

type AttendanceOvertimeRequest = {
  id: string;
  org_id: string;
  attendance_record_id: string;
  employee_id: string;
  location_id: string | null;
  requested_hours: number;
  approved_hours: number | null;
  reason: string;
  status: "pending" | "approved" | "rejected";
  requested_by: string;
  reviewed_by: string | null;
  reviewed_at: string | null;
  decision_note: string | null;
  created_at: string;
};

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          full_name: string | null;
          avatar_url: string | null;
          location_id: string | null;
          ui_preferences: Json;
          created_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["profiles"]["Row"]> & { id: string };
        Update: Partial<Database["public"]["Tables"]["profiles"]["Row"]>;
        Relationships: [];
      };
      organizations: {
        Row: {
          id: string;
          name: string;
          slug: string;
          plan: OrgPlan;
          currency: string;
          use_system_prices: boolean;
          registration_status: "pending" | "approved" | "rejected" | "suspended";
          created_by: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          slug: string;
          plan?: OrgPlan;
          currency?: string;
          use_system_prices?: boolean;
          registration_status?: "pending" | "approved" | "rejected" | "suspended";
          created_by: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["organizations"]["Row"]>;
        Relationships: [];
      };
      education_assignments: EducationDatabaseTable<
        EducationAssignment,
        "org_id" | "class_id" | "title" | "due_on" | "created_by"
      >;
      education_assignment_targets: EducationDatabaseTable<
        EducationAssignmentTarget,
        "org_id" | "assignment_id" | "student_id"
      >;
      education_assignment_submissions: EducationDatabaseTable<
        EducationAssignmentSubmission,
        "org_id" | "assignment_id" | "student_id" | "submission_text"
      >;
      education_assignment_attachments: EducationDatabaseTable<
        EducationAssignmentAttachment,
        "org_id" | "assignment_id" | "kind" | "file_name" | "content_type" | "file_size" | "storage_path"
      >;

     organization_members: {
        Row: {
          id: string;
          org_id: string;
          user_id: string | null;
          invited_email: string | null;
          role: MemberRole;
          status: MemberStatus;
          location_id: string | null;
          username: string | null;
          employee_id: string | null;
          phone: string | null;
          department: string | null;
          contact_email: string | null;
          branch_scope: "all" | "assigned" | "single";
          secondary_location_ids: string[];
          access_permissions: Record<string, unknown>;
          can_view_other_users_transactions: boolean;
          can_check_cross_branch_stock: boolean;
          must_change_password: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          user_id?: string | null;
          invited_email?: string | null;
          role?: MemberRole;
          status?: MemberStatus;
          location_id?: string | null;
          username?: string | null;
          employee_id?: string | null;
          phone?: string | null;
          department?: string | null;
          contact_email?: string | null;
          branch_scope?: "all" | "assigned" | "single";
          secondary_location_ids?: string[];
          access_permissions?: Record<string, unknown>;
          can_view_other_users_transactions?: boolean;
          can_check_cross_branch_stock?: boolean;
          must_change_password?: boolean;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["organization_members"]["Row"]>;
        Relationships: [
          {
            foreignKeyName: "organization_members_org_id_fkey";
            columns: ["org_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "organization_members_location_id_fkey";
            columns: ["location_id"];
            isOneToOne: false;
            referencedRelation: "business_locations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "products_product_category_id_fkey";
            columns: ["product_category_id"];
            isOneToOne: false;
            referencedRelation: "product_categories";
            referencedColumns: ["id"];
          }
        ];
      };

      organization_registration_attempts: {
        Row: { id: string; user_id: string; ip_hash: string | null; created_at: string };
        Insert: { id?: string; user_id: string; ip_hash?: string | null; created_at?: string };
        Update: Partial<Database["public"]["Tables"]["organization_registration_attempts"]["Row"]>;
        Relationships: [];
      };
      organization_product_requests: {
        Row: {
          organization_id: string;
          product_slug: string;
          requested_at: string;
          request_status: "pending" | "approved" | "declined";
          reviewed_at: string | null;
          reviewed_by: string | null;
        };
        Insert: {
          organization_id: string;
          product_slug: string;
          requested_at?: string;
          request_status?: "pending" | "approved" | "declined";
          reviewed_at?: string | null;
          reviewed_by?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["organization_product_requests"]["Row"]>;
        Relationships: [];
      };
      organization_capacity_reservations: {
        Row: {
          id: string;
          organization_id: string;
          resource: "users" | "branches";
          reserved_count: number;
          expires_at: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          resource: "users" | "branches";
          reserved_count: number;
          expires_at: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["organization_capacity_reservations"]["Row"]>;
        Relationships: [];
      };
      organization_registration_messages: {
        Row: {
          id: string;
          organization_id: string;
          author_user_id: string | null;
          author_type: "owner" | "platform_admin" | "system";
          message: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          author_user_id?: string | null;
          author_type: "owner" | "platform_admin" | "system";
          message: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["organization_registration_messages"]["Row"]>;
        Relationships: [];
      };
      restaurant_menu_categories: {
        Row: {
          id: string;
          org_id: string;
          name: string;
          sort_order: number;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          name: string;
          sort_order?: number;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["restaurant_menu_categories"]["Row"]>;
        Relationships: [];
      };
      restaurant_menu_items: {
        Row: {
          id: string;
          org_id: string;
          category_id: string | null;
          name: string;
          sku: string | null;
          barcode: string | null;
          description: string | null;
          image_url: string | null;
          price: number;
          item_type: "prepared" | "packaged";
          prep_station: "kitchen" | "bar" | "dessert";
          sort_order: number;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          category_id?: string | null;
          name: string;
          sku?: string | null;
          barcode?: string | null;
          description?: string | null;
          image_url?: string | null;
          price: number;
          item_type?: "prepared" | "packaged";
          prep_station?: "kitchen" | "bar" | "dessert";
          sort_order?: number;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["restaurant_menu_items"]["Row"]>;
        Relationships: [];
      };
      restaurant_modifier_groups: {
        Row: {
          id: string;
          org_id: string;
          menu_item_id: string;
          name: string;
          min_selections: number;
          max_selections: number;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          menu_item_id: string;
          name: string;
          min_selections?: number;
          max_selections?: number;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["restaurant_modifier_groups"]["Row"]>;
        Relationships: [];
      };
      restaurant_modifier_options: {
        Row: {
          id: string;
          org_id: string;
          group_id: string;
          name: string;
          price_delta: number;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          group_id: string;
          name: string;
          price_delta?: number;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["restaurant_modifier_options"]["Row"]>;
        Relationships: [];
      };
      restaurant_tables: {
        Row: {
          id: string;
          org_id: string;
          location_id: string;
          table_name: string;
          seats: number;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          location_id: string;
          table_name: string;
          seats?: number;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["restaurant_tables"]["Row"]>;
        Relationships: [];
      };
      restaurant_reservations: {
        Row: {
          id: string;
          org_id: string;
          location_id: string;
          table_id: string | null;
          guest_name: string;
          guest_phone: string;
          party_size: number;
          starts_at: string;
          ends_at: string;
          status: "waitlisted" | "confirmed" | "seated" | "completed" | "cancelled" | "no_show";
          notes: string | null;
          customer_email: string | null;
          created_by: string | null;
          reservation_source: "staff" | "online";
          customer_confirmation_token: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          location_id: string;
          table_id?: string | null;
          guest_name: string;
          guest_phone: string;
          party_size: number;
          starts_at: string;
          ends_at: string;
          status?: "waitlisted" | "confirmed" | "seated" | "completed" | "cancelled" | "no_show";
          notes?: string | null;
          customer_email?: string | null;
          created_by?: string | null;
          reservation_source?: "staff" | "online";
          customer_confirmation_token?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["restaurant_reservations"]["Row"]>;
        Relationships: [];
      };
      restaurant_catering_events: {
        Row: {
          id: string;
          org_id: string;
          location_id: string;
          customer_id: string | null;
          inquiry_source: "staff" | "customer_portal";
          estimated_budget: number | null;
          event_number: number;
          event_name: string;
          customer_name: string;
          customer_organization: string | null;
          customer_phone: string;
          customer_email: string | null;
          starts_at: string;
          event_location: string;
          guest_count: number;
          custom_menu: string;
          setup_requirements: string;
          notes: string;
          status: "inquiry" | "quoted" | "confirmed" | "preparing" | "completed" | "cancelled";
          created_by: string | null;
          updated_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          location_id: string;
          customer_id?: string | null;
          inquiry_source?: "staff" | "customer_portal";
          estimated_budget?: number | null;
          event_number?: number;
          event_name: string;
          customer_name: string;
          customer_organization?: string | null;
          customer_phone: string;
          customer_email?: string | null;
          starts_at: string;
          event_location: string;
          guest_count: number;
          custom_menu?: string;
          setup_requirements?: string;
          notes?: string;
          status?: "inquiry" | "quoted" | "confirmed" | "preparing" | "completed" | "cancelled";
          created_by?: string | null;
          updated_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["restaurant_catering_events"]["Row"]>;
        Relationships: [
          {
            foreignKeyName: "restaurant_catering_events_customer_id_fkey";
            columns: ["customer_id"];
            isOneToOne: false;
            referencedRelation: "customers";
            referencedColumns: ["id"];
          }
        ];
      };
      restaurant_catering_event_status_history: {
        Row: {
          id: string;
          org_id: string;
          event_id: string;
          previous_status: "inquiry" | "quoted" | "confirmed" | "preparing" | "completed" | "cancelled" | null;
          new_status: "inquiry" | "quoted" | "confirmed" | "preparing" | "completed" | "cancelled";
          changed_by: string | null;
          changed_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          event_id: string;
          previous_status?: "inquiry" | "quoted" | "confirmed" | "preparing" | "completed" | "cancelled" | null;
          new_status: "inquiry" | "quoted" | "confirmed" | "preparing" | "completed" | "cancelled";
          changed_by?: string | null;
          changed_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["restaurant_catering_event_status_history"]["Row"]>;
        Relationships: [];
      };
      restaurant_catering_quotes: {
        Row: {
          id: string;
          org_id: string;
          event_id: string;
          version: number;
          currency: string;
          description: string;
          total: number;
          deposit_due: number;
          expires_on: string | null;
          status: "issued" | "accepted" | "rejected" | "superseded";
          created_by: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          event_id: string;
          version: number;
          currency: string;
          description: string;
          total: number;
          deposit_due?: number;
          expires_on?: string | null;
          status?: "issued" | "accepted" | "rejected" | "superseded";
          created_by: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["restaurant_catering_quotes"]["Row"]>;
        Relationships: [];
      };
      restaurant_catering_payments: {
        Row: {
          id: string;
          org_id: string;
          event_id: string;
          quote_id: string;
          request_key: string;
          amount: number;
          payment_method: "cash" | "card" | "bank_transfer" | "mobile_money" | "other";
          reference: string | null;
          paid_at: string;
          recorded_by: string;
          invoice_id: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          event_id: string;
          quote_id: string;
          request_key: string;
          amount: number;
          payment_method: "cash" | "card" | "bank_transfer" | "mobile_money" | "other";
          reference?: string | null;
          paid_at?: string;
          recorded_by: string;
          invoice_id?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["restaurant_catering_payments"]["Row"]>;
        Relationships: [];
      };
      restaurant_catering_prep_tasks: {
        Row: {
          id: string;
          org_id: string;
          event_id: string;
          title: string;
          notes: string;
          due_at: string;
          assigned_to: string | null;
          status: "pending" | "in_progress" | "completed" | "cancelled";
          checklist: Json;
          created_by: string;
          updated_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          event_id: string;
          title: string;
          notes?: string;
          due_at: string;
          assigned_to?: string | null;
          status?: "pending" | "in_progress" | "completed" | "cancelled";
          checklist?: Json;
          created_by: string;
          updated_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["restaurant_catering_prep_tasks"]["Row"]>;
        Relationships: [];
      };
      restaurant_catering_menu_items: {
        Row: {
          id: string;
          org_id: string;
          event_id: string;
          menu_item_id: string;
          quantity: number;
          updated_by: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          event_id: string;
          menu_item_id: string;
          quantity: number;
          updated_by: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["restaurant_catering_menu_items"]["Row"]>;
        Relationships: [];
      };
      restaurant_orders: {
        Row: {
          id: string;
          org_id: string;
          location_id: string;
          order_number: number;
          cue_date: string;
          cue_number: string;
          order_type: "dine_in" | "takeaway" | "pickup" | "delivery";
          delivery_status: "not_applicable" | "unassigned" | "assigned" | "picked_up" | "in_transit" | "delivered" | "failed";
          delivery_assigned_employee_id: string | null;
          delivery_assigned_at: string | null;
          delivery_picked_up_at: string | null;
          delivery_delivered_at: string | null;
          delivery_failure_note: string | null;
          table_id: string | null;
          status: "pending_payment" | "new" | "confirmed" | "preparing" | "ready" | "served" | "completed" | "cancelled";
          payment_status: "unpaid" | "partial" | "paid";
          customer_email: string | null;
          customer_id: string | null;
          customer_tracking_token: string | null;
          customer_name: string | null;
          customer_phone: string | null;
          delivery_address: string | null;
          delivery_fee: number;
          notes: string | null;
          order_source: "staff" | "online";
          payment_option: "pay_at_fulfillment" | "paystack";
          subtotal: number;
          total: number;
          loyalty_discount: number;
          loyalty_points_redeemed: number;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          location_id: string;
          order_number?: number;
          cue_date?: string;
          cue_number?: string;
          order_type: "dine_in" | "takeaway" | "pickup" | "delivery";
          delivery_status?: "not_applicable" | "unassigned" | "assigned" | "picked_up" | "in_transit" | "delivered" | "failed";
          delivery_assigned_employee_id?: string | null;
          delivery_assigned_at?: string | null;
          delivery_picked_up_at?: string | null;
          delivery_delivered_at?: string | null;
          delivery_failure_note?: string | null;
          table_id?: string | null;
          status?: "pending_payment" | "new" | "confirmed" | "preparing" | "ready" | "served" | "completed" | "cancelled";
          payment_status?: "unpaid" | "partial" | "paid";
          customer_email?: string | null;
          customer_id?: string | null;
          customer_tracking_token?: string | null;
          customer_name?: string | null;
          customer_phone?: string | null;
          delivery_address?: string | null;
          delivery_fee?: number;
          notes?: string | null;
          order_source?: "staff" | "online";
          payment_option?: "pay_at_fulfillment" | "paystack";
          subtotal: number;
          total: number;
          loyalty_discount?: number;
          loyalty_points_redeemed?: number;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["restaurant_orders"]["Row"]>;
        Relationships: [];
      };
      restaurant_pos_drafts: {
        Row: {
          id: string;
          org_id: string;
          location_id: string;
          created_by: string;
          draft: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          location_id: string;
          created_by: string;
          draft: Json;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["restaurant_pos_drafts"]["Row"]>;
        Relationships: [];
      };
      restaurant_order_items: {
        Row: {
          id: string;
          org_id: string;
          order_id: string;
          menu_item_id: string | null;
          item_name: string;
          unit_price: number;
          quantity: number;
          line_total: number;
          cost_per_unit_snapshot: number | null;
          prep_station: "kitchen" | "bar" | "dessert";
          notes: string | null;
          kitchen_status: "new" | "preparing" | "ready" | "served" | "cancelled";
          modifier_selections: Json;
          created_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          order_id: string;
          menu_item_id?: string | null;
          item_name: string;
          unit_price: number;
          quantity: number;
          line_total: number;
          cost_per_unit_snapshot?: number | null;
          prep_station?: "kitchen" | "bar" | "dessert";
          notes?: string | null;
          kitchen_status?: "new" | "preparing" | "ready" | "served" | "cancelled";
          modifier_selections?: Json;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["restaurant_order_items"]["Row"]>;
        Relationships: [];
      };
      restaurant_order_payments: {
        Row: {
          id: string;
          org_id: string;
          order_id: string;
          bill_id: string;
          amount: number;
          tip_amount: number;
          payment_type: "payment" | "refund";
          refund_of_payment_id: string | null;
          bank_account_id: string | null;
          payment_method: "cash" | "card" | "mobile_money" | "other";
          received_by: string | null;
          payment_provider: "paystack" | null;
          payment_reference: string | null;
          paid_at: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          order_id: string;
          bill_id: string;
          amount: number;
          tip_amount?: number;
          payment_type?: "payment" | "refund";
          refund_of_payment_id?: string | null;
          bank_account_id?: string | null;
          payment_method: "cash" | "card" | "mobile_money" | "other";
          received_by?: string | null;
          payment_provider?: "paystack" | null;
          payment_reference?: string | null;
          paid_at?: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["restaurant_order_payments"]["Row"]>;
        Relationships: [];
      };
      restaurant_loyalty_transactions: {
        Row: {
          id: string;
          org_id: string;
          customer_id: string;
          order_id: string;
          source_payment_id: string | null;
          source_key: string;
          transaction_type: "earn" | "redeem" | "refund_adjustment" | "cancel_adjustment";
          points_delta: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          customer_id: string;
          order_id: string;
          source_payment_id?: string | null;
          source_key: string;
          transaction_type: "earn" | "redeem" | "refund_adjustment" | "cancel_adjustment";
          points_delta: number;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["restaurant_loyalty_transactions"]["Row"]>;
        Relationships: [];
      };
      restaurant_online_settings: {
        Row: {
          org_id: string;
          location_id: string;
          is_enabled: boolean;
          accepts_pickup: boolean;
          accepts_delivery: boolean;
          delivery_fee: number;
          send_order_emails: boolean;
          accepts_online_reservations: boolean;
          accepts_online_event_inquiries: boolean;
          reservation_timezone: string;
          reservation_hours: Json;
          reservation_duration_minutes: number;
          reservation_slot_interval_minutes: number;
          updated_by: string | null;
          updated_at: string;
        };
        Insert: {
          org_id: string;
          location_id: string;
          is_enabled?: boolean;
          accepts_pickup?: boolean;
          accepts_delivery?: boolean;
          delivery_fee?: number;
          send_order_emails?: boolean;
          accepts_online_reservations?: boolean;
          accepts_online_event_inquiries?: boolean;
          reservation_timezone?: string;
          reservation_hours?: Json;
          reservation_duration_minutes?: number;
          reservation_slot_interval_minutes?: number;
          updated_by?: string | null;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["restaurant_online_settings"]["Row"]>;
        Relationships: [];
      };
      restaurant_online_payment_attempts: {
        Row: {
          reference: string;
          org_id: string;
          location_id: string;
          order_id: string;
          confirmation_token: string;
          amount_minor: number;
          currency: "GHS" | "NGN" | "USD" | "ZAR";
          status: "pending" | "successful" | "failed";
          created_at: string;
          updated_at: string;
        };
        Insert: {
          reference: string;
          org_id: string;
          location_id: string;
          order_id: string;
          confirmation_token?: string;
          amount_minor: number;
          currency: "GHS" | "NGN" | "USD" | "ZAR";
          status?: "pending" | "successful" | "failed";
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["restaurant_online_payment_attempts"]["Row"]>;
        Relationships: [];
      };
      restaurant_bills: {
        Row: {
          id: string;
          org_id: string;
          order_id: string;
          name: string;
          split_type: "single" | "items" | "equal";
          amount: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          order_id: string;
          name: string;
          split_type?: "single" | "items" | "equal";
          amount?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["restaurant_bills"]["Row"]>;
        Relationships: [];
      };
      restaurant_bill_items: {
        Row: {
          id: string;
          org_id: string;
          bill_id: string;
          order_item_id: string;
          quantity: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          bill_id: string;
          order_item_id: string;
          quantity: number;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["restaurant_bill_items"]["Row"]>;
        Relationships: [];
      };
      restaurant_ingredients: {
        Row: {
          id: string;
          org_id: string;
          name: string;
          unit: string;
          cost_per_unit: number;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          name: string;
          unit: string;
          cost_per_unit?: number;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["restaurant_ingredients"]["Row"]>;
        Relationships: [];
      };
      restaurant_ingredient_stock: {
        Row: {
          org_id: string;
          location_id: string;
          ingredient_id: string;
          quantity: number;
          minimum_quantity: number;
          updated_at: string;
        };
        Insert: {
          org_id: string;
          location_id: string;
          ingredient_id: string;
          quantity?: number;
          minimum_quantity?: number;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["restaurant_ingredient_stock"]["Row"]>;
        Relationships: [];
      };
      restaurant_recipe_ingredients: {
        Row: {
          id: string;
          org_id: string;
          menu_item_id: string;
          ingredient_id: string;
          quantity: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          menu_item_id: string;
          ingredient_id: string;
          quantity: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["restaurant_recipe_ingredients"]["Row"]>;
        Relationships: [];
      };
      restaurant_ingredient_movements: {
        Row: {
          id: string;
          org_id: string;
          location_id: string;
          ingredient_id: string;
          order_id: string | null;
          movement_type: "adjustment" | "consumption" | "purchase_receipt" | "waste";
          purchase_order_id: string | null;
          quantity_delta: number;
          balance_after: number;
          reason: string;
          created_by: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          location_id: string;
          ingredient_id: string;
          order_id?: string | null;
          movement_type: "adjustment" | "consumption" | "purchase_receipt" | "waste";
          purchase_order_id?: string | null;
          quantity_delta: number;
          balance_after: number;
          reason: string;
          created_by: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["restaurant_ingredient_movements"]["Row"]>;
        Relationships: [];
      };
      restaurant_packaged_item_stock: {
        Row: {
          org_id: string;
          location_id: string;
          menu_item_id: string;
          quantity: number;
          minimum_quantity: number;
          updated_at: string;
        };
        Insert: {
          org_id: string;
          location_id: string;
          menu_item_id: string;
          quantity?: number;
          minimum_quantity?: number;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["restaurant_packaged_item_stock"]["Row"]>;
        Relationships: [];
      };
      restaurant_packaged_item_movements: {
        Row: {
          id: string;
          org_id: string;
          location_id: string;
          menu_item_id: string;
          order_id: string | null;
          purchase_order_id: string | null;
          transfer_id: string | null;
          movement_type: "adjustment" | "sale" | "purchase_receipt" | "waste" | "transfer_in" | "transfer_out";
          quantity_delta: number;
          balance_after: number;
          reason: string;
          created_by: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          location_id: string;
          menu_item_id: string;
          order_id?: string | null;
          purchase_order_id?: string | null;
          transfer_id?: string | null;
          movement_type: "adjustment" | "sale" | "purchase_receipt" | "waste" | "transfer_in" | "transfer_out";
          quantity_delta: number;
          balance_after: number;
          reason: string;
          created_by: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["restaurant_packaged_item_movements"]["Row"]>;
        Relationships: [];
      };
      restaurant_stocktakes: {
        Row: {
          id: string;
          org_id: string;
          location_id: string;
          inventory_type: "ingredient" | "packaged";
          item_count: number;
          variance_count: number;
          created_by: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          location_id: string;
          inventory_type: "ingredient" | "packaged";
          item_count: number;
          variance_count: number;
          created_by: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["restaurant_stocktakes"]["Row"]>;
        Relationships: [];
      };
      restaurant_stocktake_lines: {
        Row: {
          id: string;
          org_id: string;
          stocktake_id: string;
          ingredient_id: string | null;
          menu_item_id: string | null;
          expected_quantity: number;
          counted_quantity: number;
          variance: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          stocktake_id: string;
          ingredient_id?: string | null;
          menu_item_id?: string | null;
          expected_quantity: number;
          counted_quantity: number;
          variance: number;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["restaurant_stocktake_lines"]["Row"]>;
        Relationships: [];
      };
      restaurant_packaged_purchase_orders: {
        Row: {
          id: string;
          org_id: string;
          location_id: string;
          supplier_id: string;
          status: "ordered" | "partially_received" | "received";
          reference: string;
          created_by: string | null;
          received_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          location_id: string;
          supplier_id: string;
          status?: "ordered" | "partially_received" | "received";
          reference: string;
          created_by?: string | null;
          received_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["restaurant_packaged_purchase_orders"]["Row"]>;
        Relationships: [];
      };
      restaurant_packaged_purchase_items: {
        Row: {
          id: string;
          org_id: string;
          purchase_order_id: string;
          menu_item_id: string;
          ordered_quantity: number;
          quantity_received: number;
          unit_cost: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          purchase_order_id: string;
          menu_item_id: string;
          ordered_quantity: number;
          quantity_received?: number;
          unit_cost: number;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["restaurant_packaged_purchase_items"]["Row"]>;
        Relationships: [];
      };
      restaurant_day_closings: {
        Row: {
          id: string;
          org_id: string;
          location_id: string;
          business_date: string;
          expected_by_method: Json;
          counted_by_method: Json;
          variance_by_method: Json;
          closed_by: string;
          closed_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          location_id: string;
          business_date: string;
          expected_by_method: Json;
          counted_by_method: Json;
          variance_by_method: Json;
          closed_by: string;
          closed_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["restaurant_day_closings"]["Row"]>;
        Relationships: [];
      };
      restaurant_packaged_stock_transfers: {
        Row: {
          id: string;
          org_id: string;
          source_location_id: string;
          destination_location_id: string;
          menu_item_id: string;
          quantity: number;
          reason: string;
          created_by: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          source_location_id: string;
          destination_location_id: string;
          menu_item_id: string;
          quantity: number;
          reason: string;
          created_by: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["restaurant_packaged_stock_transfers"]["Row"]>;
        Relationships: [];
      };
      restaurant_ingredient_purchase_orders: {
        Row: {
          id: string;
          org_id: string;
          location_id: string;
          supplier_id: string;
          status: "ordered" | "partially_received" | "received";
          reference: string;
          invoice_reference: string | null;
          due_date: string | null;
          invoice_amount: number | null;
          invoice_reconciliation_notes: string | null;
          created_by: string | null;
          received_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          location_id: string;
          supplier_id: string;
          status?: "ordered" | "partially_received" | "received";
          reference: string;
          invoice_reference?: string | null;
          due_date?: string | null;
          invoice_amount?: number | null;
          invoice_reconciliation_notes?: string | null;
          created_by?: string | null;
          received_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["restaurant_ingredient_purchase_orders"]["Row"]>;
        Relationships: [];
      };
      restaurant_ingredient_purchase_items: {
        Row: {
          id: string;
          org_id: string;
          purchase_order_id: string;
          ingredient_id: string;
          ordered_quantity: number;
          quantity_received: number;
          unit_cost: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          purchase_order_id: string;
          ingredient_id: string;
          ordered_quantity: number;
          quantity_received?: number;
          unit_cost: number;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["restaurant_ingredient_purchase_items"]["Row"]>;
        Relationships: [];
      };
      restaurant_ingredient_receipts: {
        Row: {
          id: string;
          org_id: string;
          request_key: string;
          purchase_order_id: string;
          amount: number;
          accounting_status: "posted" | "not_configured" | "zero_value";
          journal_id: string | null;
          received_by: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          request_key: string;
          purchase_order_id: string;
          amount: number;
          accounting_status: "posted" | "not_configured" | "zero_value";
          journal_id?: string | null;
          received_by: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["restaurant_ingredient_receipts"]["Row"]>;
        Relationships: [];
      };
      restaurant_ingredient_payments: {
        Row: {
          id: string;
          org_id: string;
          request_key: string;
          purchase_order_id: string;
          amount: number;
          payment_date: string;
          payment_method: "cash" | "bank";
          bank_account_id: string | null;
          bank_transaction_id: string | null;
          journal_id: string | null;
          recorded_by: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          request_key: string;
          purchase_order_id: string;
          amount: number;
          payment_date?: string;
          payment_method: "cash" | "bank";
          bank_account_id?: string | null;
          bank_transaction_id?: string | null;
          journal_id?: string | null;
          recorded_by: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["restaurant_ingredient_payments"]["Row"]>;
        Relationships: [];
      };
      restaurant_ingredient_invoice_reconciliation_history: {
        Row: {
          id: string;
          org_id: string;
          purchase_order_id: string;
          invoice_reference: string | null;
          due_date: string | null;
          invoice_amount: number | null;
          reconciliation_notes: string | null;
          recorded_by: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          purchase_order_id: string;
          invoice_reference?: string | null;
          due_date?: string | null;
          invoice_amount?: number | null;
          reconciliation_notes?: string | null;
          recorded_by: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["restaurant_ingredient_invoice_reconciliation_history"]["Row"]>;
        Relationships: [];
      };
      restaurant_account_mappings: {
        Row: {
          org_id: string;
          cash_account_id: string | null;
          card_account_id: string | null;
          mobile_money_account_id: string | null;
          other_account_id: string | null;
          sales_revenue_account_id: string | null;
          refunds_account_id: string | null;
          tips_liability_account_id: string | null;
          ingredient_inventory_account_id: string | null;
          ingredient_payable_account_id: string | null;
          ingredient_payment_account_id: string | null;
          cash_bank_account_id: string | null;
          card_bank_account_id: string | null;
          mobile_money_bank_account_id: string | null;
          other_bank_account_id: string | null;
          updated_by: string | null;
          updated_at: string;
        };
        Insert: {
          org_id: string;
          cash_account_id?: string | null;
          card_account_id?: string | null;
          mobile_money_account_id?: string | null;
          other_account_id?: string | null;
          sales_revenue_account_id?: string | null;
          refunds_account_id?: string | null;
          tips_liability_account_id?: string | null;
          ingredient_inventory_account_id?: string | null;
          ingredient_payable_account_id?: string | null;
          ingredient_payment_account_id?: string | null;
          cash_bank_account_id?: string | null;
          card_bank_account_id?: string | null;
          mobile_money_bank_account_id?: string | null;
          other_bank_account_id?: string | null;
          updated_by?: string | null;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["restaurant_account_mappings"]["Row"]>;
        Relationships: [];
      };
      education_member_branch_scopes: EducationDatabaseTable<
        EducationBranchScope,
        "org_id" | "user_id" | "scope_type"
      >;
      education_procurement_requests: EducationDatabaseTable<
        EducationProcurementRequest,
        "org_id" | "branch_id" | "supplier_id" | "title" | "justification"
      >;
      education_procurement_request_items: EducationDatabaseTable<
        EducationProcurementRequestItem,
        "org_id" | "request_id" | "product_id" | "description" | "quantity" | "unit" | "estimated_unit_price"
      >;
      education_procurement_goods_receipts: EducationDatabaseTable<
        EducationProcurementGoodsReceipt,
        "org_id" | "branch_id" | "purchase_id" | "received_by"
      >;
      education_procurement_goods_receipt_items: EducationDatabaseTable<
        EducationProcurementGoodsReceiptItem,
        "org_id" | "receipt_id" | "purchase_item_id" | "product_id" | "quantity_received"
      >;
      education_procurement_supplier_invoices: EducationDatabaseTable<
        EducationProcurementSupplierInvoice,
        "org_id" | "branch_id" | "purchase_id" | "supplier_id" | "invoice_number" | "invoice_date" | "total" | "recorded_by"
      >;
      education_procurement_supplier_invoice_items: EducationDatabaseTable<
        EducationProcurementSupplierInvoiceItem,
        "org_id" | "invoice_id" | "purchase_item_id" | "product_id" | "quantity" | "unit_price" | "line_total"
      >;
      education_procurement_supplier_invoice_payments: EducationDatabaseTable<
        EducationProcurementSupplierInvoicePayment,
        "org_id" | "invoice_id" | "purchase_id" | "request_key" | "amount" | "bank_account_id" | "bank_transaction_id" | "recorded_by"
      >;
      education_security_visitors: EducationDatabaseTable<
        EducationSecurityVisitor,
        "org_id" | "created_branch_id" | "first_name" | "last_name" | "visitor_category"
      >;
      education_security_visits: EducationDatabaseTable<
        EducationSecurityVisit,
        "org_id" | "branch_id" | "visitor_id" | "visitor_category" | "visit_purpose" | "expected_arrival_at"
      >;
      education_security_visit_approvals: EducationDatabaseTable<
        EducationSecurityVisitApproval,
        "org_id" | "branch_id" | "visit_id" | "decision" | "decided_by" | "previous_status" | "new_status"
      >;
      education_security_visit_events: EducationDatabaseTable<
        EducationSecurityVisitEvent,
        "org_id" | "branch_id" | "visit_id" | "event_type"
      >;
      education_security_pickup_authorizations: EducationDatabaseTable<
        EducationSecurityPickupAuthorization,
        "org_id" | "branch_id" | "student_id" | "authorized_person_name" | "relationship_to_student"
      >;
      education_security_pickup_events: EducationDatabaseTable<
        EducationSecurityPickupEvent,
        "org_id" | "branch_id" | "student_id" | "pickup_person_name" | "verification_outcome" | "approval_status" | "recorded_by"
      >;
      education_security_incidents: EducationDatabaseTable<
        EducationSecurityIncident,
        "org_id" | "branch_id" | "category" | "occurred_at" | "reported_by" | "description"
      >;
      education_security_incident_history: EducationDatabaseTable<
        EducationSecurityIncidentHistory,
        "org_id" | "branch_id" | "incident_id" | "event_type" | "note"
      >;
      education_security_restrictions: EducationDatabaseTable<
        EducationSecurityRestriction,
        "org_id" | "branch_id" | "person_name" | "authorized_classification" | "effective_on" | "review_on" | "decision_maker_id" | "decision_note"
      >;
      education_security_restriction_history: EducationDatabaseTable<
        EducationSecurityRestrictionHistory,
        "org_id" | "branch_id" | "restriction_id" | "event_type" | "note"
      >;
      education_security_settings: EducationDatabaseTable<
        EducationSecuritySetting,
        "org_id" | "branch_id" | "visitor_category"
      >;
      education_security_muster_events: EducationDatabaseTable<
        EducationSecurityMusterEvent,
        "org_id" | "branch_id" | "visit_id" | "muster_status" | "recorded_by"
      >;
      education_security_notifications: EducationDatabaseTable<
        EducationSecurityNotification,
        "org_id" | "branch_id" | "event_id" | "notification_type" | "title"
      >;
      education_institution_settings: EducationDatabaseTable<
        EducationInstitutionSettings,
        "org_id" | "institution_name" | "institution_code" | "institution_type"
      >;
      education_portal_links: EducationDatabaseTable<
        EducationPortalLink,
        "org_id" | "portal_type" | "portal_path"
      >;
      education_campuses: EducationDatabaseTable<EducationCampus, "org_id" | "branch_id">;
      education_google_classroom_connections: EducationDatabaseTable<
        EducationGoogleClassroomConnection,
        "org_id" | "refresh_token_ciphertext" | "granted_scopes"
      >;
      education_google_classroom_oauth_states: EducationDatabaseTable<
        EducationGoogleClassroomOAuthState,
        "state_hash" | "org_id" | "user_id" | "expires_at"
      >;
      education_google_classroom_mappings: EducationDatabaseTable<
        EducationGoogleClassroomMapping,
        "org_id" | "google_course_id" | "class_id" | "branch_id" | "academic_year_id"
      >;
      education_google_classroom_audit_events: EducationDatabaseTable<
        EducationGoogleClassroomAuditEvent,
        "org_id" | "action"
      >;
      education_academic_years: EducationDatabaseTable<
        EducationAcademicYear,
        "org_id" | "name" | "starts_on" | "ends_on"
      >;
      education_subjects: EducationDatabaseTable<EducationSubject, "org_id" | "name">;
      education_class_subjects: EducationDatabaseTable<
        EducationClassSubject,
        "org_id" | "branch_id" | "class_id" | "subject_id"
      >;
      education_grade_bands: EducationDatabaseTable<
        EducationGradeBand,
        "org_id" | "label" | "minimum_percentage"
      >;
      education_academic_terms: EducationDatabaseTable<
        EducationAcademicTerm,
        "org_id" | "academic_year_id" | "name" | "starts_on" | "ends_on" | "sequence_number"
      >;
      education_departments: EducationDatabaseTable<EducationDepartment, "org_id" | "name">;
      education_students: EducationDatabaseTable<
        EducationStudent,
        "org_id" | "branch_id" | "first_name" | "last_name"
      >;
      education_guardians: EducationDatabaseTable<
        EducationGuardian,
        "org_id" | "first_name" | "last_name"
      >;
      education_student_guardians: EducationDatabaseTable<
        EducationStudentGuardian,
        "org_id" | "branch_id" | "student_id" | "guardian_id" | "relationship"
      >;
      education_student_consent_events: EducationDatabaseTable<
        EducationStudentConsentEvent,
        "org_id" | "branch_id" | "student_id" | "consent_type" | "disclosure_version" | "decision" | "signer_name" | "signer_relationship"
      >;
      education_expenses: EducationDatabaseTable<
        EducationExpense,
        "org_id" | "branch_id" | "category" | "description" | "amount" | "expense_date"
      >;
      education_library_books: EducationDatabaseTable<
        EducationLibraryBook,
        "org_id" | "branch_id" | "title" | "author" | "category"
      >;
      education_library_copies: EducationDatabaseTable<
        EducationLibraryCopy,
        "org_id" | "branch_id" | "book_id" | "copy_number"
      >;
      education_library_loans: EducationDatabaseTable<
        EducationLibraryLoan,
        "org_id" | "branch_id" | "copy_id" | "student_id" | "due_on"
      >;
      education_transport_vehicles: EducationDatabaseTable<
        EducationTransportVehicle,
        "org_id" | "branch_id" | "registration_number" | "make_model" | "capacity"
      >;
      education_transport_routes: EducationDatabaseTable<
        EducationTransportRoute,
        "org_id" | "branch_id" | "vehicle_id" | "name" | "driver_name" | "stops"
      >;
      education_transport_assignments: EducationDatabaseTable<
        EducationTransportAssignment,
        "org_id" | "branch_id" | "route_id" | "student_id" | "pickup_stop" | "dropoff_stop"
      >;
      education_inventory_items: EducationDatabaseTable<
        EducationInventoryItem,
        "org_id" | "branch_id" | "sku" | "name" | "category" | "unit"
      >;
      education_inventory_movements: EducationDatabaseTable<
        EducationInventoryMovement,
        "org_id" | "branch_id" | "item_id" | "movement_type" | "quantity_change" | "quantity_after" | "reason"
      >;
      education_assets: EducationDatabaseTable<
        EducationAsset,
        "org_id" | "branch_id" | "asset_tag" | "name" | "category"
      >;
      education_asset_assignments: EducationDatabaseTable<
        EducationAssetAssignment,
        "org_id" | "branch_id" | "asset_id"
      >;
      education_communications: EducationDatabaseTable<
        EducationCommunication,
        "org_id" | "branch_id" | "title" | "body" | "audience"
      >;
      education_documents: EducationDatabaseTable<
        EducationDocument,
        "org_id" | "branch_id" | "title" | "category" | "file_name" | "content_type" | "file_size" | "storage_path"
      >;
      education_notifications: EducationDatabaseTable<
        EducationNotification,
        "org_id" | "branch_id" | "user_id" | "notification_type" | "title" | "message"
      >;
      education_notification_preferences: EducationDatabaseTable<
        EducationNotificationPreference,
        "org_id" | "user_id" | "notification_type"
      >;
      education_announcement_deliveries: EducationDatabaseTable<
        EducationAnnouncementDelivery,
        "org_id" | "branch_id" | "announcement_id" | "recipient_user_id" | "channel"
      >;
      education_staff: EducationDatabaseTable<
        EducationStaff,
        "org_id" | "branch_id" | "first_name" | "last_name" | "staff_category"
      >;
      education_staff_employment_records: EducationDatabaseTable<
        EducationStaffEmploymentRecord,
        "org_id" | "branch_id" | "staff_id" | "employment_type" | "job_title" | "effective_on" | "reason" | "created_by"
      >;
      education_staff_qualifications: EducationDatabaseTable<
        EducationStaffQualification,
        "org_id" | "branch_id" | "staff_id" | "qualification"
      >;
      education_staff_contracts: EducationDatabaseTable<
        EducationStaffContract,
        "org_id" | "branch_id" | "staff_id" | "contract_type" | "position_title" | "start_on" | "status"
      >;
      education_staff_leave_requests: EducationDatabaseTable<
        EducationStaffLeaveRequest,
        "org_id" | "branch_id" | "staff_id" | "leave_type" | "starts_on" | "ends_on" | "reason" | "requested_by"
      >;
      education_staff_transfers: EducationDatabaseTable<
        EducationStaffTransfer,
        "org_id" | "staff_id" | "source_branch_id" | "destination_branch_id" | "effective_on" | "reason" | "requested_by"
      >;
      education_classes: EducationDatabaseTable<
        EducationClass,
        "org_id" | "branch_id" | "academic_year_id" | "name"
      >;
      education_student_enrollments: EducationDatabaseTable<
        EducationStudentEnrollment,
        "org_id" | "branch_id" | "student_id" | "class_id" | "academic_year_id"
      >;
      education_fee_charges: EducationDatabaseTable<
        EducationFeeCharge,
        "org_id" | "branch_id" | "student_id" | "academic_year_id" | "description" | "amount"
      >;
      education_fee_categories: EducationDatabaseTable<
        EducationFeeCategory,
        "org_id" | "code" | "name"
      >;
      education_fee_structures: EducationDatabaseTable<
        EducationFeeStructure,
        "org_id" | "branch_id" | "class_id" | "academic_year_id" | "name" | "currency_code" | "effective_start"
      >;
      education_fee_structure_items: EducationDatabaseTable<
        EducationFeeStructureItem,
        "org_id" | "structure_id" | "item_number" | "fee_category_id" | "category_code_snapshot" | "category_name_snapshot" | "description" | "amount" | "billing_frequency" | "fee_type"
      >;
      education_fee_service_selections: EducationDatabaseTable<
        EducationFeeServiceSelection,
        "org_id" | "student_id" | "structure_item_id"
      >;
      education_fee_concessions: EducationDatabaseTable<
        EducationFeeConcession,
        "org_id" | "branch_id" | "student_id" | "discount_type" | "discount_value" | "effective_start" | "reason"
      >;
      education_fee_billing_batches: EducationDatabaseTable<
        EducationFeeBillingBatch,
        "org_id" | "request_key" | "branch_id" | "class_id" | "academic_year_id" | "structure_id" | "billing_frequency" | "billing_period_key" | "period_starts_on" | "period_ends_on"
      >;
      education_fee_enrollment_billing_requests: EducationDatabaseTable<
        EducationFeeEnrollmentBillingRequest,
        "org_id" | "enrollment_id" | "branch_id" | "student_id" | "class_id" | "academic_year_id" | "structure_id"
      >;
      education_fee_billing_batch_items: EducationDatabaseTable<
        EducationFeeBillingBatchItem,
        "org_id" | "batch_id" | "student_id" | "structure_item_id" | "original_amount" | "proration_factor" | "gross_amount" | "discount_amount" | "net_amount"
      >;
      education_fee_payment_plans: EducationDatabaseTable<
        EducationFeePaymentPlan,
        "org_id" | "branch_id" | "charge_id" | "student_id" | "planned_amount" | "installment_count" | "interval_months" | "first_due_on"
      >;
      education_fee_payment_plan_installments: EducationDatabaseTable<
        EducationFeePaymentPlanInstallment,
        "org_id" | "plan_id" | "installment_number" | "due_on" | "amount"
      >;
      education_fee_schedules: EducationDatabaseTable<
        EducationFeeSchedule,
        "org_id" | "branch_id" | "class_id" | "academic_year_id" | "description" | "amount"
      >;
      education_fee_payments: EducationDatabaseTable<
        EducationFeePayment,
        "org_id" | "charge_id" | "amount" | "payment_method"
      >;
      education_guardian_fee_payment_attempts: EducationDatabaseTable<
        EducationGuardianFeePaymentAttempt,
        "reference" | "org_id" | "charge_id" | "student_id" | "guardian_id" | "user_id" | "amount" | "currency" | "payer_email"
      >;
      education_accounting_accounts: EducationDatabaseTable<
        EducationAccountingAccount,
        "org_id" | "code" | "name" | "account_type" | "normal_balance"
      >;
      education_accounting_fiscal_years: EducationDatabaseTable<
        EducationAccountingFiscalYear,
        "org_id" | "name" | "starts_on" | "ends_on"
      >;
      education_accounting_periods: EducationDatabaseTable<
        EducationAccountingPeriod,
        "org_id" | "fiscal_year_id" | "name" | "sequence_number" | "starts_on" | "ends_on"
      >;
      education_accounting_journals: EducationDatabaseTable<
        EducationAccountingJournal,
        "org_id" | "journal_number" | "fiscal_year_id" | "period_id" | "entry_date" | "description"
      >;
      education_accounting_journal_lines: EducationDatabaseTable<
        EducationAccountingJournalLine,
        "org_id" | "journal_id" | "line_number" | "account_id"
      >;
      education_accounting_source_mappings: EducationDatabaseTable<
        EducationAccountingSourceMapping,
        "org_id" | "branch_id" | "source_type" | "account_id"
      >;
      education_accounting_bank_statements: EducationDatabaseTable<
        EducationAccountingBankStatement,
        "org_id" | "branch_id" | "account_id" | "period_starts_on" | "period_ends_on"
      >;
      education_accounting_bank_statement_lines: EducationDatabaseTable<
        EducationAccountingBankStatementLine,
        "org_id" | "statement_id" | "transaction_date" | "description" | "amount"
      >;
      education_timetable_entries: EducationDatabaseTable<
        EducationTimetableEntry,
        "org_id" | "branch_id" | "class_id" | "academic_year_id" | "subject_name" | "weekday" | "starts_at" | "ends_at"
      >;
      education_admissions: EducationDatabaseTable<
        EducationAdmission,
        "org_id" | "branch_id" | "applicant_first_name" | "applicant_last_name"
      >;
      education_admission_offers: EducationDatabaseTable<
        EducationAdmissionOffer,
        "org_id" | "branch_id" | "admission_id" | "offer_number" | "expires_on" | "issued_by"
      >;
      education_attendance: EducationDatabaseTable<
        EducationAttendance,
        "org_id" | "branch_id" | "student_id" | "staff_id" | "attendance_date" | "status"
      >;
      education_lesson_attendance: EducationDatabaseTable<
        EducationLessonAttendance,
        "org_id" | "branch_id" | "timetable_entry_id" | "student_id" | "attendance_date" | "status"
      >;
      education_examinations: EducationDatabaseTable<
        EducationExamination,
        "org_id" | "branch_id" | "academic_year_id" | "name"
      >;
      education_results: EducationDatabaseTable<
        EducationResult,
        "org_id" | "branch_id" | "examination_id" | "student_id" | "subject_name" | "score" | "maximum_score"
      >;
      education_assessment_components: EducationDatabaseTable<
        EducationAssessmentComponent,
        "org_id" | "branch_id" | "examination_id" | "subject_id" | "name" | "weight_percentage" | "maximum_score"
      >;
      education_result_component_scores: EducationDatabaseTable<
        EducationResultComponentScore,
        "org_id" | "branch_id" | "examination_id" | "subject_id" | "result_id" | "component_id" | "score"
      >;
      education_student_transfers: EducationDatabaseTable<
        EducationStudentTransfer,
        "org_id" | "student_id" | "source_branch_id" | "destination_branch_id" | "effective_on" | "reason"
      >;
      business_locations: {
        Row: {
          id: string;
          org_id: string;
          name: string;
          code: string | null;
          location_type: LocationType;
          manager_name: string | null;
          address: string | null;
          city: string | null;
          region: string | null;
          country: string | null;
          phone: string | null;
          email: string | null;
          is_primary: boolean;
          is_active: boolean;
          customer_portal_enabled: boolean;
          customer_portal_slug: string;
          customer_portal_requires_approval: boolean | null;
          latitude: number | null;
          longitude: number | null;
          geofence_radius_meters: number;
          gps_verification_required: boolean;
          created_by: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          name: string;
          code?: string | null;
          location_type?: LocationType;
          manager_name?: string | null;
          address?: string | null;
          city?: string | null;
          region?: string | null;
          country?: string | null;
          phone?: string | null;
          email?: string | null;
          is_primary?: boolean;
          is_active?: boolean;
          customer_portal_enabled?: boolean;
          customer_portal_slug?: string | null;
          customer_portal_requires_approval?: boolean | null;
          latitude?: number | null;
          longitude?: number | null;
          geofence_radius_meters?: number;
          gps_verification_required?: boolean;
          created_by: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["business_locations"]["Row"]>;
        Relationships: [
          {
            foreignKeyName: "business_locations_org_id_fkey";
            columns: ["org_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          }
        ];
      };
      product_stock_levels: {
        Row: {
          id: string;
          org_id: string;
          product_id: string;
          location_id: string;
          quantity: number;
          updated_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          product_id: string;
          location_id: string;
          quantity?: number;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["product_stock_levels"]["Row"]>;
        Relationships: [
          {
            foreignKeyName: "product_stock_levels_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "product_stock_levels_location_id_fkey";
            columns: ["location_id"];
            isOneToOne: false;
            referencedRelation: "business_locations";
            referencedColumns: ["id"];
          }
        ];
      };

      stock_transfers: {
        Row: {
          id: string;
          org_id: string;
          transfer_number: number;
          reference_no: string | null;
          reason: string | null;
          transfer_date: string;
          from_location_id: string;
          to_location_id: string;
          status: TransferStatus;
          notes: string | null;
          created_by: string;
          created_at: string;
          completed_at: string | null;
          received_at: string | null;
          received_by: string | null;
        };
        Insert: {
          id?: string;
          org_id: string;
          transfer_number?: number;
          reference_no?: string | null;
          reason?: string | null;
          transfer_date?: string;
          from_location_id: string;
          to_location_id: string;
          status?: TransferStatus;
          notes?: string | null;
          created_by: string;
          created_at?: string;
          completed_at?: string | null;
          received_at?: string | null;
          received_by?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["stock_transfers"]["Row"]>;
        Relationships: [
          {
            foreignKeyName: "stock_transfers_from_location_id_fkey";
            columns: ["from_location_id"];
            isOneToOne: false;
            referencedRelation: "business_locations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "stock_transfers_to_location_id_fkey";
            columns: ["to_location_id"];
            isOneToOne: false;
            referencedRelation: "business_locations";
            referencedColumns: ["id"];
          }
        ];
      };
      stock_transfer_items: {
        Row: {
          id: string;
          transfer_id: string;
          org_id: string;
          product_id: string;
          quantity: number;
          unit_cost: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          transfer_id: string;
          org_id: string;
          product_id: string;
          quantity: number;
          unit_cost?: number;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["stock_transfer_items"]["Row"]>;
        Relationships: [
          {
            foreignKeyName: "stock_transfer_items_transfer_id_fkey";
            columns: ["transfer_id"];
            isOneToOne: false;
            referencedRelation: "stock_transfers";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "stock_transfer_items_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          }
        ];
      };
      stock_requests: {
        Row: {
          id: string;
          org_id: string;
          request_number: number;
          requested_by: string;
          requesting_location_id: string;
          source_location_id: string;
          status: StockRequestStatus;
          priority: "low" | "normal" | "high" | "urgent";
          expected_delivery_date: string | null;
          reference: string | null;
          notes: string | null;
          rejection_reason: string | null;
          transfer_id: string | null;
          submitted_at: string | null;
          approved_at: string | null;
          completed_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          request_number?: number;
          requested_by: string;
          requesting_location_id: string;
          source_location_id: string;
          status?: StockRequestStatus;
          priority?: "low" | "normal" | "high" | "urgent";
          expected_delivery_date?: string | null;
          reference?: string | null;
          notes?: string | null;
          rejection_reason?: string | null;
          transfer_id?: string | null;
          submitted_at?: string | null;
          approved_at?: string | null;
          completed_at?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["stock_requests"]["Row"]>;
        Relationships: [];
      };
      stock_request_items: {
        Row: {
          id: string;
          request_id: string;
          org_id: string;
          product_id: string;
          quantity: number;
          reason: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          request_id: string;
          org_id: string;
          product_id: string;
          quantity: number;
          reason?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["stock_request_items"]["Row"]>;
        Relationships: [];
      };
      stock_request_approvals: {
        Row: {
          id: string;
          request_id: string;
          org_id: string;
          approver_id: string;
          decision: "approved" | "rejected";
          comment: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          request_id: string;
          org_id: string;
          approver_id: string;
          decision: "approved" | "rejected";
          comment?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["stock_request_approvals"]["Row"]>;
        Relationships: [];
      };
      stock_request_timeline: {
        Row: {
          id: string;
          request_id: string;
          org_id: string;
          event: string;
          actor_id: string | null;
          details: Record<string, unknown>;
          created_at: string;
        };
        Insert: {
          id?: string;
          request_id: string;
          org_id: string;
          event: string;
          actor_id?: string | null;
          details?: Record<string, unknown>;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["stock_request_timeline"]["Row"]>;
        Relationships: [];
      };
      stock_adjustments: {
        Row: {
          id: string;
          org_id: string;
          adjustment_number: number;
          reference_no: string | null;
          adjustment_date: string;
          location_id: string | null;
          reason: string | null;
          note: string | null;
          created_by: string;
          created_at: string;
          count_type: string;
          resposible_person_id: string;
          status: string;
          adjustment_account: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          adjustment_number?: number;
          reference_no?: string | null;
          adjustment_date?: string;
          location_id?: string | null;
          reason?: string | null;
          note?: string | null;
          created_by: string;
          created_at?: string;
          count_type: string;
          resposible_person_id: string;
          status: string;
          adjustment_account: string;
        };
        Update: Partial<Database["public"]["Tables"]["stock_adjustments"]["Row"]>;
        Relationships: [
          {
            foreignKeyName: "stock_adjustments_location_id_fkey";
            columns: ["location_id"];
            isOneToOne: false;
            referencedRelation: "business_locations";
            referencedColumns: ["id"];
          }
        ];
      };
      stock_adjustment_items: {
        Row: {
          id: string;
          adjustment_id: string;
          org_id: string;
          product_id: string;
          system_stock: number;
          counted_stock: number;
          unit_cost: number;
          reason: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          adjustment_id: string;
          org_id: string;
          product_id: string;
          system_stock: number;
          counted_stock: number;
          unit_cost?: number;
          reason?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["stock_adjustment_items"]["Row"]>;
        Relationships: [
          {
            foreignKeyName: "stock_adjustment_items_adjustment_id_fkey";
            columns: ["adjustment_id"];
            isOneToOne: false;
            referencedRelation: "stock_adjustments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "stock_adjustment_items_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          }
        ];
      };

      product_import_batches: {
        Row: {
          id: string;
          org_id: string;
          file_name: string;
          total_rows: number;
          imported_count: number;
          updated_count: number;
          skipped_count: number;
          error_count: number;
          created_by: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          file_name: string;
          total_rows?: number;
          imported_count?: number;
          updated_count?: number;
          skipped_count?: number;
          error_count?: number;
          created_by: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["product_import_batches"]["Row"]>;
        Relationships: [];
      };

      currencies: {
        Row: {
          id: string;
          org_id: string;
          code: string;
          name: string;
          symbol: string;
          exchange_rate_to_base: number;
          is_active: boolean;
          is_default: boolean;
          is_base: boolean;
          last_updated_at: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          code: string;
          name: string;
          symbol: string;
          exchange_rate_to_base?: number;
          is_active?: boolean;
          is_default?: boolean;
          is_base?: boolean;
          last_updated_at?: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["currencies"]["Row"]>;
        Relationships: [];
      };
      currency_settings: {
        Row: {
          org_id: string;
          exchange_rate_source: "manual" | "frankfurter";
          rate_update_frequency: "manual" | "hourly" | "daily" | "weekly";
          decimal_places: number;
          rounding_mode: "none" | "nearest_1" | "nearest_5" | "nearest_10" | "nearest_100";
          multi_currency_enabled: boolean;
          home_currency_display: boolean;
          exchange_rate_on_transaction: boolean;
          revaluation_enabled: boolean;
          updated_at: string;
        };
        Insert: {
          org_id: string;
          exchange_rate_source?: "manual" | "frankfurter";
          rate_update_frequency?: "manual" | "hourly" | "daily" | "weekly";
          decimal_places?: number;
          rounding_mode?: "none" | "nearest_1" | "nearest_5" | "nearest_10" | "nearest_100";
          multi_currency_enabled?: boolean;
          home_currency_display?: boolean;
          exchange_rate_on_transaction?: boolean;
          revaluation_enabled?: boolean;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["currency_settings"]["Row"]>;
        Relationships: [];
      };

      company_profile: {
        Row: {
          org_id: string;
          company_name: string | null;
          registration_no: string | null;
          business_email: string | null;
          business_phone: string | null;
          whatsapp_business_number: string | null;
          customer_portal_whatsapp_message: string | null;
          website: string | null;
          tin: string | null;
          description: string | null;
          logo_url: string | null;
          customer_portal_hero_url: string | null;
          country: string | null;
          address_line1: string | null;
          address_line2: string | null;
          city: string | null;
          postcode: string | null;
          region: string | null;
          contact_name: string | null;
          contact_designation: string | null;
          contact_email: string | null;
          contact_phone: string | null;
          default_sales_tax_percent: number;
          show_logo_on_invoices: boolean;
          show_contact_on_invoices: boolean;
          sales_invoice_template: "standard" | "think-sales" | "retail";
          invoice_slogan: string | null;
          invoice_thank_you_message: string | null;
          invoice_terms_and_conditions: string | null;
          show_info_on_receipts: boolean;
          enable_barcode_on_documents: boolean;
          facebook_url: string | null;
          twitter_url: string | null;
          linkedin_url: string | null;
          youtube_url: string | null;
          vat_number: string | null;
          business_type: string | null;
          industry: string | null;
          postal_address: string | null;
          stamp_url: string | null;
          signature_url: string | null;
          updated_at: string;
        };
        Insert: {
          org_id: string;
          company_name?: string | null;
          registration_no?: string | null;
          business_email?: string | null;
          business_phone?: string | null;
          whatsapp_business_number?: string | null;
          customer_portal_whatsapp_message?: string | null;
          website?: string | null;
          tin?: string | null;
          description?: string | null;
          logo_url?: string | null;
          customer_portal_hero_url?: string | null;
          country?: string | null;
          address_line1?: string | null;
          address_line2?: string | null;
          city?: string | null;
          postcode?: string | null;
          region?: string | null;
          contact_name?: string | null;
          contact_designation?: string | null;
          contact_email?: string | null;
          contact_phone?: string | null;
          default_sales_tax_percent?: number;
          show_logo_on_invoices?: boolean;
          show_contact_on_invoices?: boolean;
          sales_invoice_template?: "standard" | "think-sales" | "retail";
          invoice_slogan?: string | null;
          invoice_thank_you_message?: string | null;
          invoice_terms_and_conditions?: string | null;
          show_info_on_receipts?: boolean;
          enable_barcode_on_documents?: boolean;
          facebook_url?: string | null;
          twitter_url?: string | null;
          linkedin_url?: string | null;
          youtube_url?: string | null;
          vat_number?: string | null;
          business_type?: string | null;
          industry?: string | null;
          postal_address?: string | null;
          stamp_url?: string | null;
          signature_url?: string | null;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["company_profile"]["Row"]>;
        Relationships: [];
      };

      org_general_settings: {
        Row: {
          org_id: string;
          business_short_name: string | null;
          default_language: string;
          timezone: string;
          date_format: string;
          time_format: "12h" | "24h";
          financial_year_start: string;
          default_tax_rate: number;
          enable_barcode_scanning: boolean;
          enable_notifications: boolean;
          enable_email_alerts: boolean;
          session_timeout_minutes: number;
          auto_logout_minutes: number;
          default_landing_page: string;
           offline_enabled: boolean;
           offline_sync_mode: "automatic" | "approval" | "manual";
           offline_data_load_mode: "automatic" | "approval" | "manual";
           block_credit_limit_exceeded: boolean;
           updated_at: string;
        };
        Insert: {
          org_id: string;
          business_short_name?: string | null;
          default_language?: string;
          timezone?: string;
          date_format?: string;
          time_format?: "12h" | "24h";
          financial_year_start?: string;
          default_tax_rate?: number;
          enable_barcode_scanning?: boolean;
          enable_notifications?: boolean;
          enable_email_alerts?: boolean;
          session_timeout_minutes?: number;
          auto_logout_minutes?: number;
          default_landing_page?: string;
          offline_enabled?: boolean;
          offline_sync_mode?: "automatic" | "approval" | "manual";
          offline_data_load_mode?: "automatic" | "approval" | "manual";
          block_credit_limit_exceeded?: boolean;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["org_general_settings"]["Row"]>;
        Relationships: [];
      };

      generated_reports: {
        Row: {
          id: string;
          org_id: string;
          report_name: string;
          report_type: string;
          format: "pdf" | "excel" | "csv";
          generated_by: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          report_name: string;
          report_type: string;
          format: "pdf" | "excel" | "csv";
          generated_by: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["generated_reports"]["Row"]>;
        Relationships: [];
      };

      customer_credit_payments: {
        Row: {
          id: string;
          org_id: string;
          customer_id: string | null;
          invoice_id: string;
          amount: number;
          payment_method: string;
          payment_date: string;
          location_id: string | null;
          invoice_location_id: string | null;
          recorded_by: string;
          notes: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          customer_id?: string | null;
          invoice_id: string;
          amount: number;
          payment_method: string;
          payment_date?: string;
          location_id?: string | null;
          invoice_location_id?: string | null;
          recorded_by: string;
          notes?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["customer_credit_payments"]["Row"]>;
        Relationships: [];
      };

      audit_logs: {
        Row: {
          id: string;
          org_id: string;
          actor_id: string | null;
          action: string;
          entity_type: string;
          entity_id: string | null;
          metadata: Record<string, unknown>;
          created_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          actor_id?: string | null;
          action: string;
          entity_type: string;
          entity_id?: string | null;
          metadata?: Record<string, unknown>;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["audit_logs"]["Row"]>;
        Relationships: [];
      };

     products: {
        Row: {
          id: string;
          org_id: string;
          sku: string;
          name: string;
          description: string | null;
          category: string | null;
          product_category_id: string | null;
          brand: string | null;
          supplier: string | null;
          barcode: string | null;
          location_id: string | null;
          unit_price: number;
          cost_price: number | null;
          stock_quantity: number;
          low_stock_threshold: number;
          unit: string;
          is_active: boolean;
          product_type: "standard" | "service" | "digital";
          is_imported: boolean;
          hsn_code: string | null;
          tax_rate: number | null;
          expiry_date: string | null;
          warranty_months: number | null;
          wholesale_price: number | null;
          vip_price: number | null;
          special_price: number | null;
          mrp: number | null;
          track_inventory: boolean;
          allow_sale: boolean;
          allow_purchase: boolean;
          allow_negative_stock: boolean;
          has_variants: boolean;
          tags: string[];
          image_urls: string[];
          status: "active" | "inactive" | "merged";
          merged_into_product_id: string | null;
          merged_at: string | null;
          merged_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          sku?: string;
          name: string;
          description?: string | null;
          category?: string | null;
          product_category_id?: string | null;
          brand?: string | null;
          supplier?: string | null;
          barcode?: string | null;
          location_id?: string | null;
          unit_price?: number;
          cost_price?: number | null;
          stock_quantity?: number;
          low_stock_threshold?: number;
          unit?: string;
          is_active?: boolean;
          product_type?: "standard" | "service" | "digital";
          is_imported?: boolean;
          hsn_code?: string | null;
          tax_rate?: number | null;
          expiry_date?: string | null;
          warranty_months?: number | null;
          wholesale_price?: number | null;
          vip_price?: number | null;
          special_price?: number | null;
          mrp?: number | null;
          track_inventory?: boolean;
          allow_sale?: boolean;
          allow_purchase?: boolean;
          allow_negative_stock?: boolean;
          has_variants?: boolean;
          tags?: string[];
          image_urls?: string[];
          status?: "active" | "inactive" | "merged";
          merged_into_product_id?: string | null;
          merged_at?: string | null;
          merged_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["products"]["Row"]>;
        Relationships: [
          {
            foreignKeyName: "products_location_id_fkey";
            columns: ["location_id"];
            isOneToOne: false;
            referencedRelation: "business_locations";
            referencedColumns: ["id"];
          }
        ];
      };
      sales: {
        Row: {
          id: string;
          org_id: string;
          sale_number: number;
          offline_operation_id: string | null;
          offline_sync_completed_at: string | null;
          document_status?:"draft" | "quotation" | "proforma" | "final";
          customer_name: string | null;
          customer_id: string | null;
          location_id: string | null;
          register_session_id: string | null;
          reference: string | null;
          sale_date: string;
          subtotal: number;
          discount_amount: number;
          tax_amount: number;
          shipping_amount: number;
          total: number;
          payment_method: string | null;
          amount_paid: number | null;
          due_date: string | null;
          sold_by: string;
          status: SaleStatus;
          refunded_amount: number;
          refund_payment_method: string | null;
          refund_register_session_id: string | null;
          status_note: string | null;
          status_changed_by: string | null;
          status_changed_at: string;
          created_at: string;
          
        };
        Insert: {
          id?: string;
          org_id: string;
          sale_number?: number;
          offline_operation_id?: string | null;
          offline_sync_completed_at?: string | null;
          document_status?:"draft" | "quotation" | "proforma" | "final";
          customer_name?: string | null;
          customer_id?: string | null;
          location_id?: string | null;
          register_session_id?: string | null;
          reference?: string | null;
          sale_date?: string;
          subtotal?: number;
          discount_amount?: number;
          tax_amount?: number;
          shipping_amount?: number;
          total?: number;
          payment_method?: string | null;
          amount_paid?: number | null;
          due_date?: string | null;
          sold_by: string;
          status?: SaleStatus;
          refunded_amount?: number;
          refund_payment_method?: string | null;
          refund_register_session_id?: string | null;
          status_note?: string | null;
          status_changed_by?: string | null;
          status_changed_at?: string;
          created_at?: string;
          
        };
        Update: Partial<Database["public"]["Tables"]["sales"]["Row"]>;
        Relationships: [
          {
            foreignKeyName: "sales_customer_id_fkey";
            columns: ["customer_id"];
            isOneToOne: false;
            referencedRelation: "customers";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "sales_location_id_fkey";
            columns: ["location_id"];
            isOneToOne: false;
            referencedRelation: "business_locations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "sales_status_changed_by_fkey";
            columns: ["status_changed_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          }
        ];
      };
      sale_items: {
        Row: {
          id: string;
          sale_id: string;
          product_id: string;
          org_id: string;
          quantity: number;
          unit_price: number;
          discount_percent: number;
          tax_percent: number;
          line_total: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          sale_id: string;
          product_id: string;
          org_id: string;
          quantity: number;
          unit_price: number;
          discount_percent?: number;
          tax_percent?: number;
          line_total: number;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["sale_items"]["Row"]>;
        Relationships: [
          {
            foreignKeyName: "sale_items_sale_id_fkey";
            columns: ["sale_id"];
            isOneToOne: false;
            referencedRelation: "sales";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "sale_items_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          }
        ];
      };
      sale_return_items: {
        Row: {
          id: string;
          org_id: string;
          sale_id: string;
          sale_item_id: string;
          product_id: string;
          quantity: number;
          unit_cost: number | null;
          location_id: string | null;
          created_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          sale_id: string;
          sale_item_id: string;
          product_id: string;
          quantity: number;
          unit_cost?: number | null;
          location_id?: string | null;
          created_by?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["sale_return_items"]["Row"]>;
        Relationships: [
          {
            foreignKeyName: "sale_return_items_sale_id_fkey";
            columns: ["sale_id"];
            isOneToOne: false;
            referencedRelation: "sales";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "sale_return_items_sale_item_id_fkey";
            columns: ["sale_item_id"];
            isOneToOne: false;
            referencedRelation: "sale_items";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "sale_return_items_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          }
        ];
      };
      suppliers: {
        Row: {
          id: string;
          org_id: string;
          name: string;
          contact_person: string | null;
          phone: string | null;
          email: string | null;
          payment_terms: string | null;
          currency: string;
          address: string | null;
          category: string | null;
          country: string | null;
          status: SupplierStatus;
          is_active: boolean;
          created_by: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          name: string;
          contact_person?: string | null;
          phone?: string | null;
          email?: string | null;
          payment_terms?: string | null;
          currency?: string;
          address?: string | null;
          category?: string | null;
          country?: string | null;
          status?: SupplierStatus;
          is_active?: boolean;
          created_by: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["suppliers"]["Row"]>;
        Relationships: [];
      };
      purchases: {
        Row: {
          id: string;
          org_id: string;
          purchase_number: number;
          supplier_id: string;
          status: PurchaseStatus;
          purchase_date: string;
          expected_delivery_date: string | null;
          reference: string | null;
          invoice_number: string | null;
          shipping_method: string | null;
          project_id: string | null;
          location_id: string;
          delivery_address: string | null;
          delivery_notes: string | null;
          subtotal: number;
          discount_amount: number;
          tax_amount: number;
          shipping_cost: number;
          total: number;
          paid_amount: number;
          payment_method: string | null;
          payment_account: string | null;
          payment_account_id: string | null;
          pay_from_account: string | null;
          purchase_note: string | null;
          internal_note: string | null;
          received_at: string | null;
          created_by: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          purchase_number?: number;
          supplier_id: string;
          status?: PurchaseStatus;
          purchase_date?: string;
          expected_delivery_date?: string | null;
          reference?: string | null;
          invoice_number?: string | null;
          shipping_method?: string | null;
          project_id?: string | null;
          location_id: string;
          delivery_address?: string | null;
          delivery_notes?: string | null;
          subtotal?: number;
          discount_amount?: number;
          tax_amount?: number;
          shipping_cost?: number;
          total?: number;
          paid_amount?: number;
          payment_method?: string | null;
          payment_account?: string | null;
          payment_account_id?: string | null;
          pay_from_account?: string | null;
          purchase_note?: string | null;
          internal_note?: string | null;
          received_at?: string | null;
          created_by: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["purchases"]["Row"]>;
        Relationships: [
          {
            foreignKeyName: "purchases_supplier_id_fkey";
            columns: ["supplier_id"];
            isOneToOne: false;
            referencedRelation: "suppliers";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "purchases_location_id_fkey";
            columns: ["location_id"];
            isOneToOne: false;
            referencedRelation: "business_locations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "purchases_project_id_fkey";
            columns: ["project_id"];
            isOneToOne: false;
            referencedRelation: "projects";
            referencedColumns: ["id"];
          }
        ];
      };
      purchase_items: {
        Row: {
          id: string;
          purchase_id: string;
          org_id: string;
          product_id: string;
          quantity: number;
          quantity_received: number;
          unit: string;
          unit_price: number;
          discount_percent: number;
          tax_percent: number;
          line_total: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          purchase_id: string;
          org_id: string;
          product_id: string;
          quantity: number;
          quantity_received?: number;
          unit?: string;
          unit_price: number;
          discount_percent?: number;
          tax_percent?: number;
          line_total: number;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["purchase_items"]["Row"]>;
        Relationships: [
          {
            foreignKeyName: "purchase_items_purchase_id_fkey";
            columns: ["purchase_id"];
            isOneToOne: false;
            referencedRelation: "purchases";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "purchase_items_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          }
        ];
      };
      branch_product_returns: {
        Row: {
          id: string;
          org_id: string;
          return_number: number;
          source_location_id: string;
          destination_location_id: string;
          return_date: string;
          requested_by: string;
          created_by: string;
          status: string;
          return_reason: string;
          priority: string;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          return_number?: number;
          source_location_id: string;
          destination_location_id: string;
          return_date?: string;
          requested_by: string;
          created_by: string;
          status?: string;
          return_reason: string;
          priority?: string;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["branch_product_returns"]["Row"]>;
        Relationships: [];
      };
      branch_product_return_items: {
        Row: {
          id: string;
          org_id: string;
          return_id: string;
          product_id: string;
          return_qty: number;
          unit_cost: number;
          return_value: number;
          condition: string;
          return_reason: string;
          inspection_notes: string | null;
          original_transfer_id: string | null;
          supplier_id: string | null;
          purchase_id: string | null;
          purchase_item_id: string | null;
          supplier_accepted_qty: number | null;
          supplier_rejected_qty: number | null;
          supplier_response_notes: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          return_id: string;
          product_id: string;
          return_qty: number;
          unit_cost: number;
          return_value: number;
          condition: string;
          return_reason: string;
          inspection_notes?: string | null;
          original_transfer_id?: string | null;
          supplier_id?: string | null;
          purchase_id?: string | null;
          purchase_item_id?: string | null;
          supplier_accepted_qty?: number | null;
          supplier_rejected_qty?: number | null;
          supplier_response_notes?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["branch_product_return_items"]["Row"]>;
        Relationships: [];
      };
      branch_product_return_consolidations: {
        Row: {
          id: string;
          org_id: string;
          consolidation_number: number;
          supplier_id: string;
          purchase_id: string;
          status: string;
          purchase_return_id: string | null;
          supplier_accepted_qty: number | null;
          supplier_rejected_qty: number | null;
          supplier_response_notes: string | null;
          supplier_responded_by: string | null;
          supplier_responded_at: string | null;
          created_by: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          consolidation_number?: number;
          supplier_id: string;
          purchase_id: string;
          status?: string;
          purchase_return_id?: string | null;
          supplier_accepted_qty?: number | null;
          supplier_rejected_qty?: number | null;
          supplier_response_notes?: string | null;
          supplier_responded_by?: string | null;
          supplier_responded_at?: string | null;
          created_by: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["branch_product_return_consolidations"]["Row"]>;
        Relationships: [];
      };
      branch_product_return_consolidation_items: {
        Row: {
          consolidation_id: string;
          return_item_id: string;
          org_id: string;
          created_at: string;
        };
        Insert: {
          consolidation_id: string;
          return_item_id: string;
          org_id: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["branch_product_return_consolidation_items"]["Row"]>;
        Relationships: [];
      };
      branch_product_return_attachments: {
        Row: {
          id: string;
          org_id: string;
          return_id: string;
          storage_path: string;
          file_name: string;
          content_type: string;
          file_size: number;
          uploaded_by: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          return_id: string;
          storage_path: string;
          file_name: string;
          content_type: string;
          file_size: number;
          uploaded_by: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["branch_product_return_attachments"]["Row"]>;
        Relationships: [];
      };
      purchase_returns: {
        Row: {
          id: string;
          org_id: string;
          return_number: number;
          purchase_id: string;
          supplier_id: string;
          location_id: string;
          status: PurchaseReturnStatus;
          return_date: string;
          return_reason: string | null;
          invoice_number: string | null;
          reference: string | null;
          notes: string | null;
          internal_notes: string | null;
          payment_status: string | null;
          refund_method: string | null;
          payment_account: string | null;
          refund_status: string;
          restocking_fee: number;
          tax_adjustment: number;
          total_return_value: number;
          refund_amount: number;
          approved_at: string | null;
          approved_by: string | null;
          created_by: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          return_number?: number;
          purchase_id: string;
          supplier_id: string;
          location_id: string;
          status?: PurchaseReturnStatus;
          return_date?: string;
          return_reason?: string | null;
          invoice_number?: string | null;
          reference?: string | null;
          notes?: string | null;
          internal_notes?: string | null;
          payment_status?: string | null;
          refund_method?: string | null;
          payment_account?: string | null;
          refund_status?: string;
          restocking_fee?: number;
          tax_adjustment?: number;
          total_return_value?: number;
          refund_amount?: number;
          approved_at?: string | null;
          approved_by?: string | null;
          created_by: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["purchase_returns"]["Row"]>;
        Relationships: [
          {
            foreignKeyName: "purchase_returns_purchase_id_fkey";
            columns: ["purchase_id"];
            isOneToOne: false;
            referencedRelation: "purchases";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "purchase_returns_supplier_id_fkey";
            columns: ["supplier_id"];
            isOneToOne: false;
            referencedRelation: "suppliers";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "purchase_returns_location_id_fkey";
            columns: ["location_id"];
            isOneToOne: false;
            referencedRelation: "business_locations";
            referencedColumns: ["id"];
          }
        ];
      };
      purchase_return_items: {
        Row: {
          id: string;
          return_id: string;
          org_id: string;
          purchase_item_id: string;
          product_id: string;
          batch_serial: string | null;
          purchased_qty: number;
          return_qty: number;
          unit_cost: number;
          return_value: number;
          return_reason: string | null;
          condition: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          return_id: string;
          org_id: string;
          purchase_item_id: string;
          product_id: string;
          batch_serial?: string | null;
          purchased_qty: number;
          return_qty: number;
          unit_cost?: number;
          return_value?: number;
          return_reason?: string | null;
          condition?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["purchase_return_items"]["Row"]>;
        Relationships: [
          {
            foreignKeyName: "purchase_return_items_return_id_fkey";
            columns: ["return_id"];
            isOneToOne: false;
            referencedRelation: "purchase_returns";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "purchase_return_items_purchase_item_id_fkey";
            columns: ["purchase_item_id"];
            isOneToOne: false;
            referencedRelation: "purchase_items";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "purchase_return_items_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          }
        ];
      };
      expenses: {
        Row: {
          id: string;
          org_id: string;
          expense_number: number;
          category: string;
          vendor: string | null;
          description: string | null;
          amount: number;
          expense_date: string;
          payment_method: string | null;
          payment_account: string | null;
          payment_account_id: string | null;
          status: ExpenseStatus;
          payment_status: ExpensePaymentStatus;
          paid_on: string | null;
          due_date: string | null;
          department: string | null;
          location_id: string | null;
          approved_by: string | null;
          approved_at: string | null;
          is_recurring: boolean;
          recurring_frequency: string | null;
          next_recurrence_date: string | null;
          parent_expense_id: string | null;
          reference_number: string | null;
          purchase_order_id: string | null;
          currency: string | null;
          tags: string[];
          expense_type: string | null;
          approver_id: string | null;
          approval_required: boolean;
          transaction_reference: string | null;
          discount_amount: number;
          recorded_by: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          expense_number?: number;
          category: string;
          vendor?: string | null;
          description?: string | null;
          amount: number;
          expense_date?: string;
          payment_method?: string | null;
          payment_account?: string | null;
          payment_account_id?: string | null;
          status?: ExpenseStatus;
          payment_status?: ExpensePaymentStatus;
          paid_on?: string | null;
          due_date?: string | null;
          department?: string | null;
          location_id?: string | null;
          approved_by?: string | null;
          approved_at?: string | null;
          is_recurring?: boolean;
          recurring_frequency?: string | null;
          next_recurrence_date?: string | null;
          parent_expense_id?: string | null;
          reference_number?: string | null;
          purchase_order_id?: string | null;
          currency?: string | null;
          tags?: string[];
          expense_type?: string | null;
          approver_id?: string | null;
          approval_required?: boolean;
          transaction_reference?: string | null;
          discount_amount?: number;
          recorded_by: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["expenses"]["Row"]>;
        Relationships: [
          {
            foreignKeyName: "expenses_location_id_fkey";
            columns: ["location_id"];
            isOneToOne: false;
            referencedRelation: "business_locations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "expenses_payment_account_id_fkey";
            columns: ["payment_account_id"];
            isOneToOne: false;
            referencedRelation: "bank_accounts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "expenses_parent_expense_id_fkey";
            columns: ["parent_expense_id"];
            isOneToOne: false;
            referencedRelation: "expenses";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "expenses_purchase_order_id_fkey";
            columns: ["purchase_order_id"];
            isOneToOne: false;
            referencedRelation: "purchases";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "expenses_approver_id_fkey";
            columns: ["approver_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          }
        ];
      };
      expense_items: {
        Row: {
          id: string;
          expense_id: string;
          org_id: string;
          description: string;
          category: string | null;
          quantity: number;
          unit_cost: number;
          tax_amount: number;
          line_total: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          expense_id: string;
          org_id: string;
          description: string;
          category?: string | null;
          quantity?: number;
          unit_cost?: number;
          tax_amount?: number;
          line_total?: number;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["expense_items"]["Row"]>;
        Relationships: [
          {
            foreignKeyName: "expense_items_expense_id_fkey";
            columns: ["expense_id"];
            isOneToOne: false;
            referencedRelation: "expenses";
            referencedColumns: ["id"];
          }
        ];
      };
      expense_attachments: {
        Row: {
          id: string;
          org_id: string;
          expense_id: string;
          storage_path: string;
          file_name: string;
          content_type: string;
          file_size: number;
          uploaded_by: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          expense_id: string;
          storage_path: string;
          file_name: string;
          content_type: string;
          file_size: number;
          uploaded_by: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["expense_attachments"]["Row"]>;
        Relationships: [
          {
            foreignKeyName: "expense_attachments_expense_id_fkey";
            columns: ["expense_id"];
            isOneToOne: false;
            referencedRelation: "expenses";
            referencedColumns: ["id"];
          }
        ];
      };
      expense_categories: {
        Row: {
          id: string;
          org_id: string;
          name: string;
          icon: string;
          color: string;
          description: string | null;
          department: string | null;
          budget_limit: number | null;
          status: ExpenseCategoryStatus;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          name: string;
          icon?: string;
          color?: string;
          description?: string | null;
          department?: string | null;
          budget_limit?: number | null;
          status?: ExpenseCategoryStatus;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["expense_categories"]["Row"]>;
        Relationships: [];
      };
      expense_budgets: {
        Row: {
          id: string;
          org_id: string;
          category: string;
          monthly_limit: number;
          created_by: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          category: string;
          monthly_limit: number;
          created_by: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["expense_budgets"]["Row"]>;
        Relationships: [];
      };
      invoices: {
        Row: {
          id: string;
          org_id: string;
          invoice_number: number;
          customer_name: string;
          amount: number;
          amount_paid: number;
          status: InvoiceStatus;
          due_date: string;
          paid_at: string | null;
          source_catering_event_id: string | null;
          source_catering_quote_id: string | null;
          source_service_job_id: string | null;
          source_service_quotation_id: string | null;
          created_by: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          invoice_number?: number;
          customer_name: string;
          amount: number;
          amount_paid?: number;
          status?: InvoiceStatus;
          due_date: string;
          paid_at?: string | null;
          source_catering_event_id?: string | null;
          source_catering_quote_id?: string | null;
          source_service_job_id?: string | null;
          source_service_quotation_id?: string | null;
          created_by: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["invoices"]["Row"]>;
        Relationships: [];
      };
      customers: {
        Row: {
          id: string;
          org_id: string;
          name: string;
          email: string | null;
          phone: string | null;
          company: string | null;
          notes: string | null;
          credit_limit: number | null;
          payment_terms_days: number;
          contact_type: string;
          alternate_phone: string | null;
          landline: string | null;
          contact_id: string | null;
          created_by: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          name: string;
          email?: string | null;
          phone?: string | null;
          company?: string | null;
          notes?: string | null;
          credit_limit?: number | null;
          payment_terms_days?: number;
          contact_type?: string;
          alternate_phone?: string | null;
          landline?: string | null;
          contact_id?: string | null;
          created_by: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["customers"]["Row"]>;
        Relationships: [];
      };
      service_categories: {
        Row: {
          id: string;
          org_id: string;
          location_id: string | null;
          name: string;
          description: string | null;
          default_duration_minutes: number;
          is_active: boolean;
          created_by: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          location_id?: string | null;
          name: string;
          description?: string | null;
          default_duration_minutes?: number;
          is_active?: boolean;
          created_by: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["service_categories"]["Row"]>;
        Relationships: [];
      };
      service_assets: {
        Row: {
          id: string;
          org_id: string;
          location_id: string;
          customer_id: string;
          asset_type: string;
          brand: string | null;
          model: string | null;
          serial_number: string | null;
          condition: string | null;
          notes: string | null;
          warranty_provider: string | null;
          warranty_reference: string | null;
          warranty_start_date: string | null;
          warranty_end_date: string | null;
          warranty_terms: string | null;
          created_by: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          location_id: string;
          customer_id: string;
          asset_type: string;
          brand?: string | null;
          model?: string | null;
          serial_number?: string | null;
          condition?: string | null;
          notes?: string | null;
          warranty_provider?: string | null;
          warranty_reference?: string | null;
          warranty_start_date?: string | null;
          warranty_end_date?: string | null;
          warranty_terms?: string | null;
          created_by: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["service_assets"]["Row"]>;
        Relationships: [];
      };
      service_technicians: {
        Row: {
          id: string;
          org_id: string;
          location_id: string;
          user_id: string;
          skills: string[];
          is_active: boolean;
          created_by: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          location_id: string;
          user_id: string;
          skills?: string[];
          is_active?: boolean;
          created_by: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["service_technicians"]["Row"]>;
        Relationships: [];
      };
      service_jobs: {
        Row: {
          id: string;
          org_id: string;
          location_id: string;
          job_number: string;
          customer_id: string;
          asset_id: string | null;
          category_id: string | null;
          technician_id: string | null;
          status: ServiceJobStatus;
          priority: ServiceJobPriority;
          reported_problem: string;
          condition_on_arrival: string;
          accessories: string[];
          intake_confirmed_by: string;
          intake_confirmed_as: "customer" | "authorized_representative";
          intake_confirmed_at: string;
          customer_update_channels: ("WhatsApp" | "SMS" | "Email")[];
          customer_update_consent_recorded_at: string | null;
          customer_update_consent_recorded_by: string | null;
          diagnosis: string | null;
          recommended_work: string | null;
          internal_notes: string | null;
          customer_notes: string | null;
          expected_completion_at: string | null;
          created_by: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          location_id: string;
          job_number: string;
          customer_id: string;
          asset_id?: string | null;
          category_id?: string | null;
          technician_id?: string | null;
          status?: ServiceJobStatus;
          priority?: ServiceJobPriority;
          reported_problem: string;
          condition_on_arrival: string;
          accessories?: string[];
          intake_confirmed_by: string;
          intake_confirmed_as: "customer" | "authorized_representative";
          intake_confirmed_at?: string;
          customer_update_channels?: ("WhatsApp" | "SMS" | "Email")[];
          customer_update_consent_recorded_at?: string | null;
          customer_update_consent_recorded_by?: string | null;
          diagnosis?: string | null;
          recommended_work?: string | null;
          internal_notes?: string | null;
          customer_notes?: string | null;
          expected_completion_at?: string | null;
          created_by: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["service_jobs"]["Row"]>;
        Relationships: [];
      };
      service_job_status_history: {
        Row: {
          id: string;
          org_id: string;
          location_id: string;
          job_id: string;
          previous_status: string | null;
          new_status: string;
          note: string | null;
          actor_id: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          location_id: string;
          job_id: string;
          previous_status?: string | null;
          new_status: string;
          note?: string | null;
          actor_id?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["service_job_status_history"]["Row"]>;
        Relationships: [];
      };
      service_job_customer_contacts: {
        Row: {
          id: string;
          org_id: string;
          location_id: string;
          job_id: string;
          direction: "incoming" | "outgoing";
          method: "phone" | "email" | "sms" | "whatsapp" | "in_person" | "other";
          outcome: "completed" | "no_answer" | "left_message" | "follow_up_needed" | "other";
          details: string;
          actor_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          location_id: string;
          job_id: string;
          direction: "incoming" | "outgoing";
          method: "phone" | "email" | "sms" | "whatsapp" | "in_person" | "other";
          outcome: "completed" | "no_answer" | "left_message" | "follow_up_needed" | "other";
          details: string;
          actor_id: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["service_job_customer_contacts"]["Row"]>;
        Relationships: [];
      };
      service_job_handovers: {
        Row: {
          id: string;
          org_id: string;
          location_id: string;
          job_id: string;
          recipient_name: string;
          recipient_type: "customer" | "authorized_representative";
          condition_on_handover: string;
          accessories_returned: string | null;
          customer_acknowledged: boolean;
          collected_at: string;
          recorded_by: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          location_id: string;
          job_id: string;
          recipient_name: string;
          recipient_type: "customer" | "authorized_representative";
          condition_on_handover: string;
          accessories_returned?: string | null;
          customer_acknowledged: boolean;
          collected_at?: string;
          recorded_by: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["service_job_handovers"]["Row"]>;
        Relationships: [];
      };
      service_job_warranty_claims: {
        Row: {
          id: string;
          org_id: string;
          location_id: string;
          original_job_id: string;
          follow_up_job_id: string;
          customer_id: string;
          asset_id: string;
          status: ServiceWarrantyClaimStatus;
          decision_note: string | null;
          decided_by: string | null;
          decided_at: string | null;
          recorded_by: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          location_id: string;
          original_job_id: string;
          follow_up_job_id: string;
          customer_id: string;
          asset_id: string;
          status?: ServiceWarrantyClaimStatus;
          decision_note?: string | null;
          decided_by?: string | null;
          decided_at?: string | null;
          recorded_by: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["service_job_warranty_claims"]["Row"]>;
        Relationships: [];
      };
      service_status_notification_settings: {
        Row: {
          org_id: string;
          enabled: boolean;
          updated_by: string | null;
          updated_at: string;
        };
        Insert: {
          org_id: string;
          enabled?: boolean;
          updated_by?: string | null;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["service_status_notification_settings"]["Row"]>;
        Relationships: [];
      };
      service_job_status_notification_outbox: {
        Row: {
          id: string;
          org_id: string;
          location_id: string;
          job_id: string;
          status: ServiceJobStatus;
          delivery_status: "pending" | "processing" | "sent" | "failed" | "skipped";
          attempt_count: number;
          provider: string | null;
          result_message: string | null;
          created_at: string;
          processed_at: string | null;
        };
        Insert: {
          id?: string;
          org_id: string;
          location_id: string;
          job_id: string;
          status: ServiceJobStatus;
          delivery_status?: "pending" | "processing" | "sent" | "failed" | "skipped";
          attempt_count?: number;
          provider?: string | null;
          result_message?: string | null;
          created_at?: string;
          processed_at?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["service_job_status_notification_outbox"]["Row"]>;
        Relationships: [];
      };
      service_appointments: {
        Row: {
          id: string;
          org_id: string;
          location_id: string;
          customer_id: string;
          asset_id: string | null;
          technician_id: string | null;
          job_id: string | null;
          title: string;
          notes: string | null;
          starts_at: string;
          ends_at: string;
          status: ServiceAppointmentStatus;
          created_by: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          location_id: string;
          customer_id: string;
          asset_id?: string | null;
          technician_id?: string | null;
          job_id?: string | null;
          title: string;
          notes?: string | null;
          starts_at: string;
          ends_at: string;
          status?: ServiceAppointmentStatus;
          created_by: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["service_appointments"]["Row"]>;
        Relationships: [];
      };
      service_appointment_status_history: {
        Row: {
          id: string;
          org_id: string;
          location_id: string;
          appointment_id: string;
          previous_status: ServiceAppointmentStatus | null;
          new_status: ServiceAppointmentStatus;
          actor_id: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          location_id: string;
          appointment_id: string;
          previous_status?: ServiceAppointmentStatus | null;
          new_status: ServiceAppointmentStatus;
          actor_id?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["service_appointment_status_history"]["Row"]>;
        Relationships: [];
      };
      service_quotations: {
        Row: {
          id: string;
          org_id: string;
          location_id: string;
          job_id: string;
          version: number;
          status: ServiceQuotationStatus;
          notes: string | null;
          subtotal: number;
          tax_rate: number;
          tax_amount: number;
          total: number;
          created_by: string;
          created_at: string;
          sent_at: string | null;
          sent_note: string | null;
          decided_at: string | null;
          decision_note: string | null;
        };
        Insert: {
          id?: string;
          org_id: string;
          location_id: string;
          job_id: string;
          version: number;
          status?: ServiceQuotationStatus;
          notes?: string | null;
          subtotal: number;
          tax_rate?: number;
          tax_amount: number;
          total: number;
          created_by: string;
          created_at?: string;
          sent_at?: string | null;
          sent_note?: string | null;
          decided_at?: string | null;
          decision_note?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["service_quotations"]["Row"]>;
        Relationships: [];
      };
      service_quotation_portal_links: {
        Row: {
          id: string;
          org_id: string;
          location_id: string;
          job_id: string;
          quotation_id: string;
          token_hash: string;
          expires_at: string;
          created_by: string;
          created_at: string;
          revoked_at: string | null;
          responded_at: string | null;
          decision: "approved" | "rejected" | null;
        };
        Insert: {
          id?: string;
          org_id: string;
          location_id: string;
          job_id: string;
          quotation_id: string;
          token_hash: string;
          expires_at?: string;
          created_by: string;
          created_at?: string;
          revoked_at?: string | null;
          responded_at?: string | null;
          decision?: "approved" | "rejected" | null;
        };
        Update: Partial<Database["public"]["Tables"]["service_quotation_portal_links"]["Row"]>;
        Relationships: [];
      };
      service_quotation_items: {
        Row: {
          id: string;
          org_id: string;
          location_id: string;
          quotation_id: string;
          description: string;
          quantity: number;
          unit_price: number;
          line_total: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          location_id: string;
          quotation_id: string;
          description: string;
          quantity: number;
          unit_price: number;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["service_quotation_items"]["Row"]>;
        Relationships: [];
      };
      service_quotation_status_history: {
        Row: {
          id: string;
          org_id: string;
          location_id: string;
          quotation_id: string;
          previous_status: ServiceQuotationStatus | null;
          new_status: ServiceQuotationStatus;
          note: string | null;
          actor_id: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          location_id: string;
          quotation_id: string;
          previous_status?: ServiceQuotationStatus | null;
          new_status: ServiceQuotationStatus;
          note?: string | null;
          actor_id?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["service_quotation_status_history"]["Row"]>;
        Relationships: [];
      };
      service_job_part_movements: {
        Row: {
          id: string;
          org_id: string;
          location_id: string;
          job_id: string;
          product_id: string;
          movement_type: "issued" | "returned";
          related_issue_id: string | null;
          quantity: number;
          returned_quantity: number;
          unit_cost: number;
          note: string | null;
          actor_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          location_id: string;
          job_id: string;
          product_id: string;
          movement_type: "issued" | "returned";
          related_issue_id?: string | null;
          quantity: number;
          returned_quantity?: number;
          unit_cost?: number;
          note?: string | null;
          actor_id: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["service_job_part_movements"]["Row"]>;
        Relationships: [];
      };
      service_invoice_payments: {
        Row: {
          id: string;
          org_id: string;
          location_id: string;
          job_id: string;
          invoice_id: string;
          amount: number;
          payment_method: "Cash" | "Card" | "Bank Transfer" | "Mobile Money" | "Other";
          payment_date: string;
          balance_after: number;
          notes: string | null;
          recorded_by: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          location_id: string;
          job_id: string;
          invoice_id: string;
          amount: number;
          payment_method: "Cash" | "Card" | "Bank Transfer" | "Mobile Money" | "Other";
          payment_date: string;
          balance_after: number;
          notes?: string | null;
          recorded_by: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["service_invoice_payments"]["Row"]>;
        Relationships: [];
      };

      employees: {
        Row: {
          id: string;
          org_id: string;
          employee_number: number;
          full_name: string;
          email: string | null;
          phone: string | null;
          job_title: string | null;
          department: string | null;
          location_id: string | null;
          avatar_url: string | null;
          employment_type: EmploymentType;
          monthly_salary: number;
          hire_date: string;
          status: "active" | "inactive";
          on_leave_until: string | null;
          created_by: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          employee_number?: number;
          full_name: string;
          email?: string | null;
          phone?: string | null;
          job_title?: string | null;
          department?: string | null;
          location_id?: string | null;
          avatar_url?: string | null;
          employment_type?: EmploymentType;
          monthly_salary: number;
          hire_date?: string;
          status?: "active" | "inactive";
          on_leave_until?: string | null;
          created_by: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["employees"]["Row"]>;
        Relationships: [];
      };
      payroll_runs: {
        Row: {
          id: string;
          org_id: string;
          period_label: string;
          period_month: string;
          status: PayrollRunStatus;
          approval_status: PayrollApprovalStatus;
          approved_by: string | null;
          approved_at: string | null;
          payroll_type: string | null;
          pay_period_start: string | null;
          pay_period_end: string | null;
          payment_date: string | null;
          total_amount: number;
          gross_pay: number;
          deductions: number;
          allowances: number;
          employer_cost: number;
          net_pay: number;
          employee_count: number;
          expense_id: string | null;
          processed_by: string | null;
          processed_at: string | null;
          run_by: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          period_label: string;
          period_month: string;
          status?: PayrollRunStatus;
          approval_status?: PayrollApprovalStatus;
          approved_by?: string | null;
          approved_at?: string | null;
          payroll_type?: string | null;
          pay_period_start?: string | null;
          pay_period_end?: string | null;
          payment_date?: string | null;
          total_amount: number;
          gross_pay?: number;
          deductions?: number;
          allowances?: number;
          employer_cost?: number;
          net_pay?: number;
          employee_count: number;
          expense_id?: string | null;
          processed_by?: string | null;
          processed_at?: string | null;
          run_by: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["payroll_runs"]["Row"]>;
        Relationships: [];
      };
      payroll_run_items: {
        Row: {
          id: string;
          payroll_run_id: string;
          org_id: string;
          employee_id: string | null;
          employee_name: string;
          basic_pay: number;
          deductions: number;
          net_pay: number;
          amount: number;
          allowances: number;
          overtime: number;
          bonus: number;
          tax: number;
          ssnit: number;
          payment_status: "pending" | "partially_paid" | "paid";
          paid_at: string | null;
          paid_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          payroll_run_id: string;
          org_id: string;
          employee_id?: string | null;
          employee_name: string;
          basic_pay?: number;
          deductions?: number;
          net_pay?: number;
          amount: number;
          allowances?: number;
          overtime?: number;
          bonus?: number;
          tax?: number;
          ssnit?: number;
          payment_status?: "pending" | "partially_paid" | "paid";
          paid_at?: string | null;
          paid_by?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["payroll_run_items"]["Row"]>;
        Relationships: [
          {
            foreignKeyName: "payroll_run_items_payroll_run_id_fkey";
            columns: ["payroll_run_id"];
            isOneToOne: false;
            referencedRelation: "payroll_runs";
            referencedColumns: ["id"];
          }
        ];
      };
      payroll_approval_history: {
        Row: {
          id: string;
          org_id: string;
          payroll_run_id: string;
          actor_id: string | null;
          action: "draft" | "submitted" | "approved" | "rejected" | "paid";
          notes: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          payroll_run_id: string;
          actor_id?: string | null;
          action: "draft" | "submitted" | "approved" | "rejected" | "paid";
          notes?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["payroll_approval_history"]["Row"]>;
        Relationships: [];
      };
      payslips: {
        Row: {
          id: string;
          org_id: string;
          payroll_run_id: string;
          payroll_run_item_id: string;
          employee_id: string | null;
          employee_name: string;
          employee_number: number | null;
          department: string | null;
          job_title: string | null;
          location_id: string | null;
          employment_type: EmploymentType | null;
          hire_date: string | null;
          period_label: string;
          pay_period_start: string;
          pay_period_end: string;
          payment_date: string;
          payment_method: string | null;
          bank_name: string | null;
          account_number: string | null;
          mobile_money_number: string | null;
          payment_reference: string | null;
          currency: string;
          payroll_reference: string;
          earnings: Array<{ description: string; amount: number }>;
          deductions: Array<{ description: string; amount: number }>;
          total_earnings: number;
          total_deductions: number;
          net_pay: number;
          notes: string | null;
          status: PayslipStatus;
          generated_at: string;
          archived_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          payroll_run_id: string;
          payroll_run_item_id: string;
          employee_id?: string | null;
          employee_name: string;
          employee_number?: number | null;
          department?: string | null;
          job_title?: string | null;
          location_id?: string | null;
          employment_type?: EmploymentType | null;
          hire_date?: string | null;
          period_label: string;
          pay_period_start: string;
          pay_period_end: string;
          payment_date: string;
          payment_method?: string | null;
          bank_name?: string | null;
          account_number?: string | null;
          mobile_money_number?: string | null;
          payment_reference?: string | null;
          currency?: string;
          payroll_reference: string;
          earnings?: Array<{ description: string; amount: number }>;
          deductions?: Array<{ description: string; amount: number }>;
          total_earnings?: number;
          total_deductions?: number;
          net_pay?: number;
          notes?: string | null;
          status?: PayslipStatus;
          generated_at?: string;
          archived_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["payslips"]["Row"]>;
        Relationships: [];
      };
      payslip_events: {
        Row: {
          id: string;
          org_id: string;
          payslip_id: string;
          actor_id: string | null;
          event_type: "generated" | "viewed" | "downloaded" | "printed" | "emailed" | "regenerated";
          metadata: Record<string, unknown>;
          created_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          payslip_id: string;
          actor_id?: string | null;
          event_type: "generated" | "viewed" | "downloaded" | "printed" | "emailed" | "regenerated";
          metadata?: Record<string, unknown>;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["payslip_events"]["Row"]>;
        Relationships: [];
      };
      attendance_records: {
        Row: {
          id: string;
          org_id: string;
          employee_id: string;
          location_id: string | null;
          work_date: string;
          check_in: string | null;
          check_out: string | null;
          status: AttendanceStatus;
          work_type: string;
          total_hours: number;
          overtime_hours: number;
          notes: string | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          employee_id: string;
          location_id?: string | null;
          work_date: string;
          check_in?: string | null;
          check_out?: string | null;
          status?: AttendanceStatus;
          work_type?: string;
          total_hours?: number;
          overtime_hours?: number;
          notes?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["attendance_records"]["Row"]>;
        Relationships: [
          {
            foreignKeyName: "attendance_records_employee_id_fkey";
            columns: ["employee_id"];
            isOneToOne: false;
            referencedRelation: "employees";
            referencedColumns: ["id"];
          }
        ];
      };
      attendance_management_settings: AttendanceManagementTable<
        AttendanceManagementSettings,
        "org_id"
      >;
      attendance_shifts: AttendanceManagementTable<
        AttendanceShift,
        "org_id" | "name" | "starts_at" | "ends_at"
      >;
      attendance_shift_rotations: AttendanceManagementTable<
        AttendanceShiftRotation,
        "org_id" | "name" | "shift_ids" | "employee_ids" | "start_date"
      >;
      attendance_shift_assignments: AttendanceManagementTable<
        AttendanceShiftAssignment,
        "org_id" | "shift_id" | "employee_id" | "assignment_date"
      >;
      attendance_correction_requests: AttendanceManagementTable<
        AttendanceCorrectionRequest,
        "org_id" | "employee_id" | "work_date" | "reason" | "requested_by"
      >;
      attendance_break_policies: AttendanceManagementTable<
        AttendanceBreakPolicy,
        "org_id" | "name" | "duration_minutes"
      >;
      attendance_break_sessions: AttendanceManagementTable<
        AttendanceBreakSession,
        "org_id" | "employee_id"
      >;
      attendance_overtime_requests: AttendanceManagementTable<
        AttendanceOvertimeRequest,
        "org_id" | "attendance_record_id" | "employee_id" | "requested_hours" | "reason" | "requested_by"
      >;
      leave_types: {
        Row: {
          id: string;
          org_id: string;
          name: string;
          color: string;
          is_paid: boolean;
          default_annual_days: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          name: string;
          color?: string;
          is_paid?: boolean;
          default_annual_days?: number;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["leave_types"]["Row"]>;
        Relationships: [];
      };
      leave_requests: {
        Row: {
          id: string;
          org_id: string;
          employee_id: string;
          leave_type_id: string;
          start_date: string;
          end_date: string;
          duration_days: number;
          reason: string | null;
          status: LeaveStatus;
          applied_on: string;
          decided_by: string | null;
          decided_at: string | null;
          decision_note: string | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          employee_id: string;
          leave_type_id: string;
          start_date: string;
          end_date: string;
          duration_days: number;
          reason?: string | null;
          status?: LeaveStatus;
          applied_on?: string;
          decided_by?: string | null;
          decided_at?: string | null;
          decision_note?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["leave_requests"]["Row"]>;
        Relationships: [
          {
            foreignKeyName: "leave_requests_employee_id_fkey";
            columns: ["employee_id"];
            isOneToOne: false;
            referencedRelation: "employees";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "leave_requests_leave_type_id_fkey";
            columns: ["leave_type_id"];
            isOneToOne: false;
            referencedRelation: "leave_types";
            referencedColumns: ["id"];
          }
        ];
      };
      leave_balances: {
        Row: {
          id: string;
          org_id: string;
          employee_id: string;
          year: number;
          allocated_days: number;
          used_days: number;
          updated_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          employee_id: string;
          year: number;
          allocated_days?: number;
          used_days?: number;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["leave_balances"]["Row"]>;
        Relationships: [
          {
            foreignKeyName: "leave_balances_employee_id_fkey";
            columns: ["employee_id"];
            isOneToOne: false;
            referencedRelation: "employees";
            referencedColumns: ["id"];
          }
        ];
      };
      held_sales: {
        Row: {
          id: string;
          org_id: string;
          location_id: string | null;
          kind: HeldSaleKind;
          customer_id: string | null;
          customer_name: string | null;
          customer_phone: string | null;
          order_note: string | null;
          items: unknown;
          subtotal: number;
          discount_amount: number;
          tax_amount: number;
          total: number;
          created_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          location_id?: string | null;
          kind?: HeldSaleKind;
          customer_id?: string | null;
          customer_name?: string | null;
          customer_phone?: string | null;
          order_note?: string | null;
          items?: unknown;
          subtotal?: number;
          discount_amount?: number;
          tax_amount?: number;
          total?: number;
          created_by?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["held_sales"]["Row"]>;
        Relationships: [];
      };
      register_closures: {
        Row: {
          id: string;
          org_id: string;
          location_id: string | null;
          register_session_id: string | null;
          scope: "all" | "individual";
          cashier_id: string | null;
          cashier_name: string | null;
          period_start: string;
          period_end: string;
          sales_count: number;
          sales_total: number;
          cash_total: number;
          cash_in: number;
          cash_out: number;
          card_total: number;
          momo_total: number;
          other_total: number;
          expenses_total: number;
          net_total: number;
          actual_cash: number | null;
          opening_cash: number;
          variance: number | null;
          variance_reason: string | null;
          status: "approved" | "pending_approval" | "rejected" | "reopened";
          approved_by: string | null;
          approved_at: string | null;
          closed_by: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          location_id?: string | null;
          register_session_id?: string | null;
          scope?: "all" | "individual";
          cashier_id?: string | null;
          cashier_name?: string | null;
          period_start: string;
          period_end: string;
          sales_count?: number;
          sales_total?: number;
          cash_total?: number;
          cash_in?: number;
          cash_out?: number;
          card_total?: number;
          momo_total?: number;
          other_total?: number;
          expenses_total?: number;
          net_total?: number;
          actual_cash?: number | null;
          opening_cash?: number;
          variance?: number | null;
          variance_reason?: string | null;
          status?: "approved" | "pending_approval" | "rejected" | "reopened";
          approved_by?: string | null;
          approved_at?: string | null;
          closed_by: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["register_closures"]["Row"]>;
        Relationships: [];
      };
      pos_register_sessions: {
        Row: {
          id: string;
          org_id: string;
          location_id: string;
          cashier_id: string;
          cashier_name: string | null;
          register_name: string;
          shift: string | null;
          opening_cash: number;
          notes: string | null;
          status: "open" | "closed";
          opened_at: string;
          closed_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          location_id: string;
          cashier_id: string;
          cashier_name?: string | null;
          register_name?: string;
          shift?: string | null;
          opening_cash?: number;
          notes?: string | null;
          status?: "open" | "closed";
          opened_at?: string;
          closed_at?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["pos_register_sessions"]["Row"]>;
        Relationships: [];
      };
      pos_cash_movements: {
        Row: {
          id: string;
          org_id: string;
          location_id: string;
          register_session_id: string;
          movement_type: "cash_in" | "cash_out" | "paid_out";
          amount: number;
          reason: string;
          reference: string | null;
          created_by: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          location_id: string;
          register_session_id: string;
          movement_type: "cash_in" | "cash_out" | "paid_out";
          amount: number;
          reason: string;
          reference?: string | null;
          created_by: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["pos_cash_movements"]["Row"]>;
        Relationships: [];
      };
      customer_portal_settings: {
        Row: {
          id: string;
          org_id: string;
          portal_theme: "light" | "dark";
          portal_color_theme: "green" | "navy" | "teal" | "plum" | "fintech" | "royal" | "harvest" | "eclipse";
          is_enabled: boolean;
          branch_storefronts_enabled: boolean;
          schedule_enabled: boolean;
          active_from: string;
          active_until: string;
          schedule_timezone: string;
          account_requirement: CustomerAccountRequirement;
          require_approval_before_processing: boolean;
          allow_customer_select_delivery: boolean;
          standard_delivery_fee: number;
          express_delivery_fee: number;
          pickup_delivery_fee: number;
          allow_order_notes: boolean;
          allow_view_order_status: boolean;
          allow_create_account: boolean;
          require_email_verification: boolean;
          show_prices_to_customers: boolean;
          allow_customer_location_selection: boolean;
          allow_guest_orders: boolean;
          require_customer_account: boolean;
          auto_reserve_stock_on_approval: boolean;
          send_email_notifications: boolean;
          send_whatsapp_notifications: boolean;
          allow_customer_invoice_download: boolean;
          updated_by: string | null;
          updated_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          portal_theme?: "light" | "dark";
          portal_color_theme?: "green" | "navy" | "teal" | "plum" | "fintech" | "royal" | "harvest" | "eclipse";
          is_enabled?: boolean;
          branch_storefronts_enabled?: boolean;
          schedule_enabled?: boolean;
          active_from?: string;
          active_until?: string;
          schedule_timezone?: string;
          account_requirement?: CustomerAccountRequirement;
          require_approval_before_processing?: boolean;
          allow_customer_select_delivery?: boolean;
          standard_delivery_fee?: number;
          express_delivery_fee?: number;
          pickup_delivery_fee?: number;
          allow_order_notes?: boolean;
          allow_view_order_status?: boolean;
          allow_create_account?: boolean;
          require_email_verification?: boolean;
          show_prices_to_customers?: boolean;
          allow_customer_location_selection?: boolean;
          allow_guest_orders?: boolean;
          require_customer_account?: boolean;
          auto_reserve_stock_on_approval?: boolean;
          send_email_notifications?: boolean;
          send_whatsapp_notifications?: boolean;
          allow_customer_invoice_download?: boolean;
          updated_by?: string | null;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["customer_portal_settings"]["Row"]>;
        Relationships: [];
      };
      customer_orders: {
        Row: {
          id: string;
          org_id: string;
          order_number: string;
          customer_id: string | null;
          voice_note_url?: string | null;
          guest_name: string;
          guest_phone: string;
          guest_email: string | null;
          delivery_address: string;
          delivery_option: string | null;
          delivery_fee: number;
          notes: string | null;
          subtotal: number;
          total: number;
          payment_method: string;
          payment_status: OrderPaymentStatus;
          delivery_status: OrderDeliveryStatus;
          status: CustomerOrderStatus;
          admin_notes: string | null;
          stock_checked: boolean;
          location_id: string | null;
          sales_person_id: string | null;
          expected_delivery_date: string | null;
          stock_reserved: boolean;
          rejection_reason: string | null;
          approved_by: string | null;
          approved_at: string | null;
          linked_sale_id: string | null;
          access_token: string;
          created_at: string;
          updated_at: string;
          customer_received_at: string | null;
          customer_feedback: string | null;
        };
        Insert: {
          id?: string;
          org_id: string;
          order_number?: string;
          customer_id?: string | null;
          voice_note_url?: string | null;
          guest_name: string;
          guest_phone: string;
          guest_email?: string | null;
          delivery_address: string;
          delivery_option?: string | null;
          delivery_fee?: number;
          notes?: string | null;
          subtotal?: number;
          total?: number;
          payment_method?: string;
          payment_status?: OrderPaymentStatus;
          delivery_status?: OrderDeliveryStatus;
          status?: CustomerOrderStatus;
          admin_notes?: string | null;
          stock_checked?: boolean;
          location_id?: string | null;
          sales_person_id?: string | null;
          expected_delivery_date?: string | null;
          stock_reserved?: boolean;
          rejection_reason?: string | null;
          approved_by?: string | null;
          approved_at?: string | null;
          linked_sale_id?: string | null;
          access_token?: string;
          created_at?: string;
          updated_at?: string;
          customer_received_at?: string | null;
          customer_feedback?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["customer_orders"]["Row"]>;
        Relationships: [
          {
            foreignKeyName: "customer_orders_customer_id_fkey";
            columns: ["customer_id"];
            isOneToOne: false;
            referencedRelation: "customers";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "customer_orders_location_id_fkey";
            columns: ["location_id"];
            isOneToOne: false;
            referencedRelation: "business_locations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "customer_orders_linked_sale_id_fkey";
            columns: ["linked_sale_id"];
            isOneToOne: false;
            referencedRelation: "sales";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "customer_orders_sales_person_id_fkey";
            columns: ["sales_person_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          }
        ];
      };
      customer_order_items: {
        Row: {
          id: string;
          order_id: string;
          org_id: string;
          product_id: string;
          product_name: string;
          quantity: number;
          unit_price: number;
          line_total: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          order_id: string;
          org_id: string;
          product_id: string;
          product_name: string;
          quantity: number;
          unit_price: number;
          line_total: number;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["customer_order_items"]["Row"]>;
        Relationships: [
          {
            foreignKeyName: "customer_order_items_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "customer_orders";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "customer_order_items_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          }
        ];
      };
      customer_order_timeline: {
        Row: {
          id: string;
          order_id: string;
          org_id: string;
          title: string;
          actor_name: string;
          actor_id: string | null;
          status: string;
          notes: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          order_id: string;
          org_id: string;
          title: string;
          actor_name: string;
          actor_id?: string | null;
          status?: string;
          notes?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["customer_order_timeline"]["Row"]>;
        Relationships: [
          {
            foreignKeyName: "customer_order_timeline_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "customer_orders";
            referencedColumns: ["id"];
          }
        ];
      };
      notifications: {
        Row: {
          id: string;
          org_id: string;
          user_id: string | null;
          location_id: string | null;
          title: string;
          message: string;
          type: string;
          channel: "in_app" | "email" | "whatsapp";
          entity_type: string;
          entity_id: string | null;
          recipient_contact: string | null;
          is_read: boolean;
          status: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          user_id?: string | null;
          location_id?: string | null;
          title: string;
          message: string;
          type: string;
          channel?: "in_app" | "email" | "whatsapp";
          entity_type?: string;
          entity_id?: string | null;
          recipient_contact?: string | null;
          is_read?: boolean;
          status?: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["notifications"]["Row"]>;
        Relationships: [
          {
            foreignKeyName: "notifications_location_id_fkey";
            columns: ["location_id"];
            isOneToOne: false;
            referencedRelation: "business_locations";
            referencedColumns: ["id"];
          }
        ];
      };
      bank_accounts: {
        Row: {
          id: string;
          org_id: string;
          name: string;
          account_type: BankAccountType;
          account_number: string | null;
          logo_url: string | null;
          opening_balance: number;
          current_balance: number;
          created_by: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          name: string;
          account_type?: BankAccountType;
          account_number?: string | null;
          logo_url?: string | null;
          opening_balance?: number;
          current_balance?: number;
          created_by: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["bank_accounts"]["Row"]>;
        Relationships: [];
      };
      bank_transactions: {
        Row: {
          id: string;
          org_id: string;
          account_id: string;
          type: BankTransactionType;
          amount: number;
          description: string | null;
          counterparty_name: string | null;
          transaction_category: string | null;
          transaction_date: string;
          recorded_by: string;
          source_expense_id: string | null;
          source_restaurant_payment_id: string | null;
          source_restaurant_ingredient_payment_id: string | null;
          location_id: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          account_id: string;
          type: BankTransactionType;
          amount: number;
          description?: string | null;
          counterparty_name?: string | null;
          transaction_category?: string | null;
          transaction_date?: string;
          recorded_by: string;
          source_expense_id?: string | null;
          source_restaurant_payment_id?: string | null;
          source_restaurant_ingredient_payment_id?: string | null;
          location_id?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["bank_transactions"]["Row"]>;
        Relationships: [
          {
            foreignKeyName: "bank_transactions_account_id_fkey";
            columns: ["account_id"];
            isOneToOne: false;
            referencedRelation: "bank_accounts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bank_transactions_source_expense_id_fkey";
            columns: ["source_expense_id"];
            isOneToOne: false;
            referencedRelation: "expenses";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bank_transactions_location_id_fkey";
            columns: ["location_id"];
            isOneToOne: false;
            referencedRelation: "business_locations";
            referencedColumns: ["id"];
          }
        ];
      };
      sale_payment_allocations: {
        Row: {
          id: string;
          org_id: string;
          sale_id: string;
          payment_method: string;
          account_id: string | null;
          amount: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          sale_id: string;
          payment_method: string;
          account_id?: string | null;
          amount: number;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["sale_payment_allocations"]["Row"]>;
        Relationships: [];
      };
      assets: {
        Row: {
          id: string;
          org_id: string;
          name: string;
          category: string | null;
          purchase_date: string;
          purchase_cost: number;
          current_value: number;
          status: "in_use" | "under_repair" | "disposed";
          location: string | null;
          notes: string | null;
          created_by: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          name: string;
          category?: string | null;
          purchase_date?: string;
          purchase_cost?: number;
          current_value?: number;
          status?: "in_use" | "under_repair" | "disposed";
          location?: string | null;
          notes?: string | null;
          created_by: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["assets"]["Row"]>;
        Relationships: [];
      };
      projects: {
        Row: {
          id: string;
          org_id: string;
          name: string;
          customer_id: string | null;
          status: "planning" | "active" | "on_hold" | "completed" | "cancelled";
          start_date: string | null;
          end_date: string | null;
          budget: number | null;
          description: string | null;
          created_by: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          name: string;
          customer_id?: string | null;
          status?: "planning" | "active" | "on_hold" | "completed" | "cancelled";
          start_date?: string | null;
          end_date?: string | null;
          budget?: number | null;
          description?: string | null;
          created_by: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["projects"]["Row"]>;
        Relationships: [
          {
            foreignKeyName: "projects_customer_id_fkey";
            columns: ["customer_id"];
            isOneToOne: false;
            referencedRelation: "customers";
            referencedColumns: ["id"];
          }
        ];
      };
      ai_insights: {
        Row: {
          id: string;
          org_id: string;
          content: string;
          generated_by: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          content: string;
          generated_by: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["ai_insights"]["Row"]>;
        Relationships: [];
      };
      ai_chat_conversations: {
        Row: {
          id: string;
          org_id: string;
          user_id: string;
          title: string;
          messages: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          user_id: string;
          title: string;
          messages: Json;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["ai_chat_conversations"]["Row"]>;
        Relationships: [];
      };
      ai_usage_events: {
        Row: {
          id: string;
          org_id: string;
          user_id: string;
          model: string;
          status: "pending" | "succeeded" | "failed";
          input_tokens: number;
          output_tokens: number;
          latency_ms: number;
          error_code: string | null;
          created_at: string;
          completed_at: string | null;
        };
        Insert: {
          id?: string;
          org_id: string;
          user_id: string;
          model: string;
          status?: "pending" | "succeeded" | "failed";
          input_tokens?: number;
          output_tokens?: number;
          latency_ms?: number;
          error_code?: string | null;
          created_at?: string;
          completed_at?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["ai_usage_events"]["Row"]>;
        Relationships: [];
      };
      organization_role_themes: {
        Row: {
          org_id: string;
          role_key: string;
          theme_key: string;
          updated_at: string;
        };
        Insert: {
          org_id: string;
          role_key: string;
          theme_key: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["organization_role_themes"]["Row"]>;
        Relationships: [];
      };
      communication_channels: {
        Row: {
          id: string;
          org_id: string;
          name: string;
          channel_type: "Branch" | "Group" | "Direct" | "Announcement";
          location_id: string | null;
          created_by: string | null;
          archived: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          name: string;
          channel_type?: "Branch" | "Group" | "Direct" | "Announcement";
          location_id?: string | null;
          created_by?: string | null;
          archived?: boolean;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["communication_channels"]["Row"]>;
        Relationships: [];
      };
      communication_message_history: {
        Row: {
          id: string;
          org_id: string;
          template_id: string | null;
          customer_id: string | null;
          event: string | null;
          channel: string;
          recipient: string | null;
          rendered_subject: string | null;
          rendered_content: string;
          status: "Pending" | "Sent" | "Delivered" | "Read" | "Failed" | "Cancelled";
          sent_by: string | null;
          branch_scope: string | null;
          created_at: string;
          delivery_provider: string | null;
          delivery_recipient: string | null;
          failure_reason: string | null;
        };
        Insert: {
          id?: string;
          org_id: string;
          template_id?: string | null;
          customer_id?: string | null;
          event?: string | null;
          channel: string;
          recipient?: string | null;
          rendered_subject?: string | null;
          rendered_content: string;
          status?: "Pending" | "Sent" | "Delivered" | "Read" | "Failed" | "Cancelled";
          sent_by?: string | null;
          branch_scope?: string | null;
          created_at?: string;
          delivery_provider?: string | null;
          delivery_recipient?: string | null;
          failure_reason?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["communication_message_history"]["Row"]>;
        Relationships: [];
      };
      communication_messages: {
        Row: {
          id: string;
          channel_id: string;
          user_id: string;
          body: string | null;
          pinned: boolean;
          created_at: string;
          attachment_name: string | null;
          attachment_path: string | null;
          attachment_type: string | null;
          attachment_size: number | null;
        };
        Insert: {
          id?: string;
          channel_id: string;
          user_id: string;
          body?: string | null;
          pinned?: boolean;
          created_at?: string;
          attachment_name?: string | null;
          attachment_path?: string | null;
          attachment_type?: string | null;
          attachment_size?: number | null;
        };
        Update: Partial<Database["public"]["Tables"]["communication_messages"]["Row"]>;
        Relationships: [];
      };
      communication_channel_members: {
        Row: {
          channel_id: string;
          user_id: string;
          created_at: string;
        };
        Insert: {
          channel_id: string;
          user_id: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["communication_channel_members"]["Row"]>;
        Relationships: [];
      };
      customer_message_preferences: {
        Row: {
          id: string;
          org_id: string;
          customer_id: string;
          whatsapp: boolean;
          sms: boolean;
          email: boolean;
          portal_notification: boolean;
          preferred_channel: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          customer_id: string;
          whatsapp?: boolean;
          sms?: boolean;
          email?: boolean;
          portal_notification?: boolean;
          preferred_channel?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["customer_message_preferences"]["Row"]>;
        Relationships: [];
      };
      product_duplicate_settings: {
        Row: {
          org_id: string;
          control_mode: "allow" | "warn" | "block_exact" | "block_exact_similar";
          similarity_threshold: number;
          barcode_validation: "allow" | "warn" | "block";
          updated_at: string;
        };
        Insert: {
          org_id: string;
          control_mode?: "allow" | "warn" | "block_exact" | "block_exact_similar";
          similarity_threshold?: number;
          barcode_validation?: "allow" | "warn" | "block";
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["product_duplicate_settings"]["Row"]>;
        Relationships: [];
      };
      product_categories: {
        Row: {
          id: string;
          org_id: string;
          name: string;
          code: string;
          description: string | null;
          status: "active" | "inactive";
          icon: string | null;
          color: string | null;
          parent_id: string | null;
          display_order: number;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          name: string;
          code: string;
          description?: string | null;
          status?: "active" | "inactive";
          icon?: string | null;
          color?: string | null;
          parent_id?: string | null;
          display_order?: number;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["product_categories"]["Row"]>;
        Relationships: [
          {
            foreignKeyName: "product_categories_org_id_fkey";
            columns: ["org_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "product_categories_parent_fk";
            columns: ["parent_id"];
            isOneToOne: false;
            referencedRelation: "product_categories";
            referencedColumns: ["id"];
          }
        ];
      };
      organization_product_entitlements: {
        Row: {
          organization_id: string;
          product_slug: string;
          plan_id: string | null;
          status: "pending" | "trial" | "active" | "grace" | "suspended" | "expired" | "cancelled";
          current_period_start: string | null;
          current_period_end: string | null;
          trial_ends_at: string | null;
          grace_ends_at: string | null;
          cancel_at_period_end: boolean;
          cancelled_at: string | null;
          source: string;
          source_version: number;
          source_updated_at: string;
          organization_status: "active" | "trial" | "pending" | "rejected" | "suspended" | "expired";
          registration_state: "pending" | "information_requested" | "approved" | "rejected";
          organization_expires_at: string | null;
          projected_at: string;
        };
        Insert: {
          organization_id: string;
          product_slug: string;
          plan_id?: string | null;
          status: "pending" | "trial" | "active" | "grace" | "suspended" | "expired" | "cancelled";
          current_period_start?: string | null;
          current_period_end?: string | null;
          trial_ends_at?: string | null;
          grace_ends_at?: string | null;
          cancel_at_period_end?: boolean;
          cancelled_at?: string | null;
          source: string;
          source_version: number;
          source_updated_at: string;
          organization_status: "active" | "trial" | "pending" | "rejected" | "suspended" | "expired";
          registration_state: "pending" | "information_requested" | "approved" | "rejected";
          organization_expires_at?: string | null;
          projected_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["organization_product_entitlements"]["Row"]>;
        Relationships: [];
      };
      organization_product_access_assignments: {
        Row: {
          org_id: string;
          user_id: string;
          product_slug: string;
          is_active: boolean;
          created_by: string | null;
          updated_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          org_id: string;
          user_id: string;
          product_slug: string;
          is_active?: boolean;
          created_by?: string | null;
          updated_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["organization_product_access_assignments"]["Row"]>;
        Relationships: [];
      };
      organization_product_role_templates: {
        Row: {
          org_id: string;
          product_slug: string;
          role_key: string;
          name: string | null;
          permissions: Json;
          updated_at: string;
          updated_by: string | null;
        };
        Insert: {
          org_id: string;
          product_slug: string;
          role_key: string;
          name?: string | null;
          permissions?: Json;
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["organization_product_role_templates"]["Row"]>;
        Relationships: [];
      };
      organization_role_templates: {
        Row: {
          org_id: string;
          role_key: string;
          name: string | null;
          permissions: Json;
          updated_at: string;
        };
        Insert: {
          org_id: string;
          role_key: string;
          name?: string | null;
          permissions?: Json;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["organization_role_templates"]["Row"]>;
        Relationships: [];
      };
      organization_member_product_permissions: {
        Row: {
          org_id: string;
          user_id: string;
          product_slug: string;
          role_key: string;
          permissions_mode: "inherit" | "custom";
          permissions: Json;
          updated_at: string;
          updated_by: string | null;
        };
        Insert: {
          org_id: string;
          user_id: string;
          product_slug: string;
          role_key: string;
          permissions_mode?: "inherit" | "custom";
          permissions?: Json;
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["organization_member_product_permissions"]["Row"]>;
        Relationships: [];
      };
      organization_product_access_audit: {
        Row: {
          id: string;
          org_id: string;
          user_id: string;
          product_slug: string;
          action: "assigned" | "revoked";
          actor_id: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          user_id: string;
          product_slug: string;
          action: "assigned" | "revoked";
          actor_id?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["organization_product_access_audit"]["Row"]>;
        Relationships: [];
      };
    };
    Views: {
      public_product_catalog: {
        Row: {
          id: string;
          org_id: string;
          name: string;
          category: string | null;
          brand: string | null;
          unit_price: number;
          stock_quantity: number;
          sku: string;
          image_urls: string[];
        };
        Relationships: [];
      };
    };
    Functions: {
      education_fee_category_save: {
        Args: {
          p_org_id: string;
          p_category_id: string | null;
          p_branch_id: string | null;
          p_code: string;
          p_name: string;
          p_description: string | null;
          p_classification: string;
          p_default_amount: number | null;
          p_currency_code: string;
          p_billing_frequency: EducationFeeCategory["billing_frequency"];
          p_fee_type: EducationFeeCategory["fee_type"];
          p_refundable: boolean;
          p_tax_treatment: EducationFeeCategory["tax_treatment"];
          p_tax_rate: number | null;
          p_income_account_id: string | null;
          p_default_due_days: number | null;
          p_proration_method: EducationFeeCategory["proration_method"];
          p_is_active: boolean;
        };
        Returns: string;
      };
      education_fee_structure_save: {
        Args: {
          p_org_id: string;
          p_structure_id: string | null;
          p_branch_id: string;
          p_class_id: string;
          p_academic_year_id: string;
          p_term_id: string | null;
          p_name: string;
          p_currency_code: string;
          p_effective_start: string;
          p_effective_end: string | null;
          p_supersedes_structure_id: string | null;
          p_items: Json;
        };
        Returns: string;
      };
      education_fee_structure_submit: {
        Args: { p_org_id: string; p_structure_id: string };
        Returns: boolean;
      };
      education_fee_structure_review: {
        Args: {
          p_org_id: string;
          p_structure_id: string;
          p_decision: "approved" | "rejected";
          p_note?: string | null;
        };
        Returns: boolean;
      };
      education_fee_structure_publish: {
        Args: { p_org_id: string; p_structure_id: string };
        Returns: boolean;
      };
      education_fee_structure_archive: {
        Args: { p_org_id: string; p_structure_id: string; p_reason: string };
        Returns: boolean;
      };
      education_fee_service_selection_save: {
        Args: {
          p_org_id: string;
          p_structure_item_id: string;
          p_student_id: string;
          p_is_selected: boolean;
        };
        Returns: boolean;
      };
      education_fee_concession_save: {
        Args: {
          p_org_id: string;
          p_branch_id: string;
          p_student_id: string;
          p_fee_category_id: string | null;
          p_structure_item_id: string | null;
          p_discount_type: "fixed" | "percentage";
          p_discount_value: number;
          p_effective_start: string;
          p_effective_end: string | null;
          p_reason: string;
        };
        Returns: string;
      };
      education_fee_concession_review: {
        Args: {
          p_org_id: string;
          p_concession_id: string;
          p_decision: "approved" | "rejected";
          p_note?: string | null;
        };
        Returns: boolean;
      };
      education_fee_billing_preview: {
        Args: {
          p_org_id: string;
          p_structure_id: string;
          p_billing_frequency: EducationFeeStructureItem["billing_frequency"];
          p_billing_period_key: string;
          p_period_starts_on: string;
          p_period_ends_on: string;
          p_request_key: string;
          p_student_id?: string | null;
          p_enrollment_request_id?: string | null;
        };
        Returns: string;
      };
      education_fee_billing_batch_review: {
        Args: {
          p_org_id: string;
          p_batch_id: string;
          p_decision: "approved" | "rejected";
          p_note?: string | null;
        };
        Returns: boolean;
      };
      education_fee_billing_batch_post: {
        Args: { p_org_id: string; p_batch_id: string };
        Returns: number;
      };
      education_fee_payment_plan_create: {
        Args: {
          p_org_id: string;
          p_charge_id: string;
          p_installment_count: number;
          p_first_due_on: string;
          p_interval_months: number;
        };
        Returns: string;
      };
      education_fee_payment_plan_cancel: {
        Args: { p_org_id: string; p_plan_id: string; p_reason: string };
        Returns: boolean;
      };
      create_attendance_shift_rotation: {
        Args: {
          p_org_id: string;
          p_name: string;
          p_shift_ids: string[];
          p_employee_ids: string[];
          p_start_date: string;
          p_weeks?: number;
        };
        Returns: string;
      };
      get_restaurant_loyalty_balance: {
        Args: { p_org_id: string; p_customer_id: string };
        Returns: number;
      };
      create_restaurant_order_with_loyalty: {
        Args: {
          p_org_id: string;
          p_location_id: string;
          p_order_type: "dine_in" | "takeaway" | "pickup" | "delivery";
          p_table_id: string | null;
          p_customer_name: string | null;
          p_customer_phone: string | null;
          p_delivery_address: string | null;
          p_notes: string | null;
          p_items: Json;
          p_created_by: string;
          p_customer_id: string | null;
          p_request_key: string;
          p_payments: Json;
          p_tip_amount: number;
          p_points_to_redeem: number;
          p_expected_total: number;
        };
        Returns: Array<{
          order_id: string;
          order_number: number;
          bill_id: string;
          payment_status: "unpaid" | "partial" | "paid";
          points_earned: number;
          points_redeemed: number;
          loyalty_discount: number;
        }>;
      };
      transition_service_appointment: {
        Args: { p_appointment_id: string; p_new_status: ServiceAppointmentStatus };
        Returns: undefined;
      };
      transition_service_job: {
        Args: { p_job_id: string; p_new_status: ServiceJobStatus; p_note?: string | null };
        Returns: undefined;
      };
      create_service_quotation: {
        Args: { p_job_id: string; p_items: Json; p_notes?: string | null; p_tax_rate?: number };
        Returns: string;
      };
      transition_service_quotation: {
        Args: { p_quotation_id: string; p_new_status: string; p_note?: string | null };
        Returns: undefined;
      };
      get_service_repair_portal_view: {
        Args: { p_token_hash: string };
        Returns: Json;
      };
      respond_to_service_repair_portal: {
        Args: { p_token_hash: string; p_decision: string; p_note?: string | null };
        Returns: undefined;
      };
      issue_service_job_parts: {
        Args: { p_job_id: string; p_items: Json; p_note?: string | null };
        Returns: undefined;
      };
      return_service_job_part: {
        Args: { p_issue_id: string; p_quantity: number; p_note: string };
        Returns: undefined;
      };
      create_service_job_invoice: {
        Args: { p_job_id: string; p_due_date: string };
        Returns: Array<{ invoice_id: string; invoice_number: number }>;
      };
      record_service_invoice_payment: {
        Args: {
          p_org_id: string;
          p_invoice_id: string;
          p_amount: number;
          p_payment_method: "Cash" | "Card" | "Bank Transfer" | "Mobile Money" | "Other";
          p_payment_date: string;
          p_notes?: string | null;
        };
        Returns: string;
      };
      record_service_job_handover: {
        Args: {
          p_job_id: string;
          p_recipient_name: string;
          p_recipient_type: "customer" | "authorized_representative";
          p_condition_on_handover: string;
          p_accessories_returned: string | null;
          p_customer_acknowledged: boolean;
        };
        Returns: string;
      };
      record_covered_service_job_handover: {
        Args: {
          p_job_id: string;
          p_recipient_name: string;
          p_recipient_type: "customer" | "authorized_representative";
          p_condition_on_handover: string;
          p_accessories_returned: string | null;
          p_customer_acknowledged: boolean;
        };
        Returns: string;
      };
      create_service_job_warranty_claim: {
        Args: {
          p_org_id: string;
          p_location_id: string;
          p_customer_id: string;
          p_asset_id: string;
          p_original_job_id: string;
          p_job_number: string;
          p_priority: ServiceJobPriority;
          p_reported_problem: string;
          p_technician_id: string | null;
          p_condition_on_arrival: string;
          p_accessories: string[];
          p_intake_confirmed_by: string;
          p_intake_confirmed_as: "customer" | "authorized_representative";
          p_customer_update_channels: ("WhatsApp" | "SMS" | "Email")[];
          p_customer_update_consent_acknowledged: boolean;
        };
        Returns: string;
      };
      claim_service_job_status_notifications: {
        Args: { p_batch_limit: number };
        Returns: Array<{
          id: string;
          org_id: string;
          location_id: string;
          job_id: string;
          status: ServiceJobStatus;
        }>;
      };
      decide_service_job_warranty_claim: {
        Args: { p_claim_id: string; p_decision: "covered" | "not_covered"; p_note: string };
        Returns: undefined;
      };
      get_platform_usage_snapshot: {
        Args: { p_since: string };
        Returns: {
          organization_id: string;
          active_users: number;
          branches: number;
          products: number;
          customers: number;
          orders: number;
          purchase_count: number;
          sales_volume: number;
          ai_usage: number;
          monthly_activity: number;
        }[];
      };
      place_customer_portal_order: {
        Args: {
          p_org_id: string;
          p_guest_name: string;
          p_guest_phone: string;
          p_guest_email: string | null;
          p_delivery_address: string;
          p_delivery_option: string | null;
          p_location_id: string | null;
          p_notes: string | null;
          p_voice_note_url: string | null;
          p_items: Json;
        };
        Returns: {
          order_id: string;
          order_number: string;
          access_token: string;
          branch_name: string | null;
          total: number;
        }[];
      };
      review_attendance_correction: {
        Args: {
          p_request_id: string;
          p_decision: string;
          p_decision_note?: string | null;
        };
        Returns: undefined;
      };
      update_attendance_location_geofence: {
        Args: {
          p_org_id: string;
          p_location_id: string;
          p_latitude: number | null;
          p_longitude: number | null;
          p_radius_meters: number;
          p_gps_verification_required: boolean;
        };
        Returns: undefined;
      };
      review_attendance_overtime_request: {
        Args: {
          p_request_id: string;
          p_decision: string;
          p_approved_hours?: number | null;
          p_decision_note?: string | null;
        };
        Returns: undefined;
      };
      place_customer_portal_order_for_branch: {
        Args: {
          p_org_id: string;
          p_branch_slug: string;
          p_guest_name: string;
          p_guest_phone: string;
          p_guest_email: string | null;
          p_delivery_address: string;
          p_delivery_option: string | null;
          p_notes: string | null;
          p_voice_note_url: string | null;
          p_items: Json;
        };
        Returns: {
          order_id: string;
          order_number: string;
          access_token: string;
          branch_name: string | null;
          total: number;
        }[];
      };
      confirm_customer_portal_order_received: {
        Args: { p_access_token: string; p_feedback: string | null };
        Returns: string;
      };
      get_ai_usage_summary: {
        Args: { p_org_id: string };
        Returns: {
          total_requests: number;
          successful_requests: number;
          failed_requests: number;
          input_tokens: number;
          output_tokens: number;
          average_latency_ms: number;
          recent_errors: Json;
        }[];
      };
      reserve_ai_usage_request: {
        Args: { p_org_id: string; p_user_id: string; p_model: string };
        Returns: string | null;
      };
      list_pos_sales: {
        Args: {
          p_org_id: string;
          p_from: string | null;
          p_to: string | null;
          p_location_ids: string[] | null;
          p_location_id: string | null;
          p_cashier_id: string | null;
          p_payment_method: string;
          p_status: string;
          p_payment_status: string;
          p_search: string;
          p_sort_by: string;
          p_sort_direction: string;
          p_page: number;
          p_page_size: number;
        };
        Returns: Json;
      };
      record_purchase_bank_payment: {
        Args: {
          p_purchase_id: string;
          p_org_id: string;
          p_bank_account_id: string;
          p_amount: number;
          p_actor_id: string;
        };
        Returns: number;
      };
      education_procurement_create_request: {
        Args: {
          p_org_id: string;
          p_branch_id: string;
          p_supplier_id: string;
          p_title: string;
          p_justification: string;
          p_needed_by: string | null;
          p_items: Json;
        };
        Returns: string;
      };
      education_procurement_submit_request: {
        Args: { p_org_id: string; p_request_id: string };
        Returns: string;
      };
      education_procurement_review_request: {
        Args: { p_org_id: string; p_request_id: string; p_decision: string; p_note?: string | null };
        Returns: string;
      };
      education_procurement_receive_goods: {
        Args: {
          p_org_id: string;
          p_purchase_id: string;
          p_delivery_reference: string | null;
          p_notes: string | null;
          p_items: Json;
        };
        Returns: string;
      };
      education_procurement_record_supplier_invoice: {
        Args: {
          p_org_id: string;
          p_purchase_id: string;
          p_invoice_number: string;
          p_invoice_date: string;
          p_due_date: string | null;
          p_tax_amount: number;
          p_discount_amount: number;
          p_shipping_amount: number;
          p_total: number;
          p_notes: string | null;
          p_items: Json;
        };
        Returns: string;
      };
      education_procurement_review_supplier_invoice: {
        Args: { p_org_id: string; p_invoice_id: string; p_decision: string; p_note?: string | null };
        Returns: string;
      };
      education_procurement_void_disputed_invoice: {
        Args: { p_org_id: string; p_invoice_id: string; p_note: string };
        Returns: string;
      };
      education_procurement_record_supplier_payment: {
        Args: {
          p_org_id: string;
          p_invoice_id: string;
          p_bank_account_id: string;
          p_amount: number;
          p_request_key: string;
        };
        Returns: string;
      };
      transfer_bank_funds: {
        Args: {
          p_org_id: string;
          p_source_account_id: string;
          p_destination_account_id: string;
          p_amount: number;
          p_transaction_date: string;
          p_description: string | null;
        };
        Returns: undefined;
      };
      submit_branch_product_return: {
        Args: {
          p_org_id: string;
          p_actor_id: string;
          p_source_location_id: string;
          p_destination_location_id: string;
          p_return_date: string;
          p_return_reason: string;
          p_priority: string;
          p_notes: string | null;
          p_items: { product_id: string; quantity: number; condition: string; reason: string; inspection_notes?: string | null; transfer_id?: string | null }[];
        };
        Returns: { return_id: string; return_number: number }[];
      };
      consolidate_branch_product_returns: {
        Args: { p_org_id: string; p_actor_id: string; p_return_item_ids: string[] };
        Returns: { consolidation_id: string; consolidation_number: number }[];
      };
      create_branch_return_purchase_return: {
        Args: { p_org_id: string; p_actor_id: string; p_consolidation_id: string };
        Returns: { purchase_return_id: string; purchase_return_number: number }[];
      };
      record_branch_product_supplier_response: {
        Args: {
          p_org_id: string;
          p_actor_id: string;
          p_consolidation_id: string;
          p_responses: { return_item_id: string; accepted_quantity: number; rejected_quantity: number }[];
          p_notes: string | null;
        };
        Returns: undefined;
      };
      create_organization_registration: {
        Args: {
          p_user_id: string;
          p_name: string;
          p_slug: string;
          p_ip_hash?: string | null;
          p_product_slugs: string[];
        };
        Returns: { organization_id: string; created: boolean }[];
      };
      review_organization_registration_products: {
        Args: {
          p_organization_id: string;
          p_registration_status: "approved" | "rejected";
          p_reviewed_by: string;
        };
        Returns: boolean;
      };
      reserve_organization_capacity: {
        Args: {
          p_organization_id: string;
          p_resource: "users" | "branches";
          p_limit: number;
          p_additional?: number;
        };
        Returns: string;
      };
      release_organization_capacity: {
        Args: {
          p_reservation_id: string;
        };
        Returns: undefined;
      };
      request_organization_product: {
        Args: {
          p_organization_id: string;
          p_product_slug: string;
        };
        Returns: string;
      };
      open_pos_register_sessions: {
        Args: {
          p_org_id: string;
          p_cashier_id: string;
          p_cashier_name: string;
          p_shift: string;
          p_notes: string | null;
          p_sessions: { location_id: string; opening_cash: number }[];
        };
        Returns: { id: string; location_id: string }[];
      };
      adjust_product_stock_at_location: {
        Args: { p_product_id: string; p_location_id: string; p_org_id: string; p_delta: number };
        Returns: void;
      };
      peek_product_sku_seq: {
        Args: Record<string, never>;
        Returns: number;
      };
      create_communication_channel: {
        Args: {
          p_org_id: string;
          p_name: string;
          p_channel_type: string;
          p_location_id?: string | null;
        };
        Returns: Database["public"]["Tables"]["communication_channels"]["Row"][];
      };
      merge_products: {
        Args: {
          p_org_id: string;
          p_master_id: string;
          p_secondary_ids: string[];
          p_actor_id: string;
          p_pricing_strategy?: string;
          p_custom_price?: number | null;
          p_custom_cost?: number | null;
          p_details_options?: Record<string, unknown>;
        };
        Returns: {
          success: boolean;
          master_product_id: string;
          merged_count: number;
          consolidated_stock: number;
          records_transferred: number;
        };
      };
      get_bank_account_trend_changes: {
        Args: {
          p_org_id: string;
          p_month_start: string;
          p_year_start: string;
          p_as_of: string;
        };
        Returns: {
          account_id: string;
          month_change: number;
          year_change: number;
        }[];
      };
      create_restaurant_order: {
        Args: {
          p_org_id: string;
          p_location_id: string;
          p_order_type: string;
          p_table_id: string | null;
          p_customer_name: string | null;
          p_customer_phone: string | null;
          p_delivery_address: string | null;
          p_notes: string | null;
          p_items: Json;
          p_created_by: string;
        };
        Returns: Database["public"]["Tables"]["restaurant_orders"]["Row"];
      };
      create_restaurant_order_with_payment: {
        Args: {
          p_org_id: string;
          p_location_id: string;
          p_order_type: string;
          p_table_id: string | null;
          p_customer_name: string | null;
          p_customer_phone: string | null;
          p_delivery_address: string | null;
          p_notes: string | null;
          p_items: Json;
          p_created_by: string;
          p_request_key: string;
          p_payment_method: string;
          p_tip_amount: number;
        };
        Returns: {
          order_id: string;
          order_number: number;
          bill_id: string;
          payment_status: string;
        }[];
      };
      create_restaurant_order_with_split_payment: {
        Args: {
          p_org_id: string;
          p_location_id: string;
          p_order_type: string;
          p_table_id: string | null;
          p_customer_name: string | null;
          p_customer_phone: string | null;
          p_delivery_address: string | null;
          p_notes: string | null;
          p_items: Json;
          p_created_by: string;
          p_request_key: string;
          p_payments: Json;
          p_tip_amount: number;
        };
        Returns: {
          order_id: string;
          order_number: number;
          bill_id: string;
          payment_status: string;
        }[];
      };
      create_restaurant_catering_quote: {
        Args: {
          p_org_id: string;
          p_event_id: string;
          p_currency: string;
          p_description: string;
          p_total: number;
          p_deposit_due: number;
          p_expires_on: string | null;
          p_created_by: string;
        };
        Returns: { quote_id: string; quote_version: number }[];
      };
      record_restaurant_catering_payment: {
        Args: {
          p_org_id: string;
          p_event_id: string;
          p_quote_id: string;
          p_request_key: string;
          p_amount: number;
          p_payment_method: string;
          p_reference: string | null;
          p_paid_at: string;
          p_recorded_by: string;
        };
        Returns: { payment_id: string; total_paid: number; balance_due: number }[];
      };
      issue_restaurant_catering_final_invoice: {
        Args: {
          p_org_id: string;
          p_event_id: string;
          p_due_date: string;
          p_created_by: string;
        };
        Returns: {
          invoice_id: string;
          invoice_number: number;
          amount: number;
          amount_paid: number;
          balance_due: number;
        }[];
      };
      create_restaurant_catering_prep_task: {
        Args: {
          p_org_id: string;
          p_event_id: string;
          p_title: string;
          p_notes: string;
          p_due_at: string;
          p_assigned_to: string | null;
          p_checklist: Json;
          p_created_by: string;
        };
        Returns: Database["public"]["Tables"]["restaurant_catering_prep_tasks"]["Row"];
      };
      update_restaurant_catering_prep_task: {
        Args: {
          p_org_id: string;
          p_task_id: string;
          p_status: string;
          p_assigned_to: string | null;
          p_updated_by: string;
        };
        Returns: Database["public"]["Tables"]["restaurant_catering_prep_tasks"]["Row"];
      };
      update_restaurant_catering_prep_checklist_item: {
        Args: {
          p_org_id: string;
          p_task_id: string;
          p_item_index: number;
          p_completed: boolean;
          p_updated_by: string;
        };
        Returns: Database["public"]["Tables"]["restaurant_catering_prep_tasks"]["Row"];
      };
      replace_restaurant_catering_menu_plan: {
        Args: {
          p_org_id: string;
          p_event_id: string;
          p_menu_items: Json;
          p_updated_by: string;
        };
        Returns: Database["public"]["Tables"]["restaurant_catering_menu_items"]["Row"][];
      };
      consume_restaurant_online_order_rate_limit: {
        Args: { p_location_id: string; p_ip_hash: string };
        Returns: boolean;
      };
      create_restaurant_online_reservation: {
        Args: {
          p_org_id: string;
          p_branch_slug: string;
          p_guest_name: string;
          p_guest_phone: string;
          p_guest_email: string;
          p_party_size: number;
          p_starts_at: string;
          p_notes: string;
        };
        Returns: {
          reservation_id: string;
          confirmation_token: string;
          starts_at: string;
          ends_at: string;
        }[];
      };
      get_restaurant_online_reservation_slots: {
        Args: {
          p_org_id: string;
          p_branch_slug: string;
          p_date: string;
          p_party_size: number;
        };
        Returns: { slot_starts_at: string }[];
      };
      get_restaurant_online_reservation_confirmation: {
        Args: { p_token: string };
        Returns: {
          guest_name: string;
          party_size: number;
          starts_at: string;
          ends_at: string;
          status: string;
          branch_name: string;
        }[];
      };
      cancel_restaurant_online_reservation: {
        Args: { p_token: string };
        Returns: boolean;
      };
      create_restaurant_online_order: {
        Args: {
          p_org_id: string;
          p_branch_slug: string;
          p_fulfillment: string;
          p_customer_name: string;
          p_customer_phone: string;
          p_customer_email: string;
          p_delivery_address: string | null;
          p_notes: string | null;
          p_payment_option: string;
          p_payment_reference: string | null;
          p_currency: string | null;
          p_items: Json;
        };
        Returns: {
          order_id: string;
          order_number: number;
          total: number;
          amount_minor: number;
          confirmation_token: string | null;
        }[];
      };
      cancel_restaurant_online_payment_attempt: {
        Args: { p_reference: string };
        Returns: undefined;
      };
      record_restaurant_online_payment: {
        Args: { p_reference: string; p_amount_minor: number; p_currency: string };
        Returns: string;
      };
      get_restaurant_online_order_confirmation: {
        Args: { p_token: string };
        Returns: {
          order_number: number;
          payment_status: string;
          payment_attempt_status: string;
        }[];
      };
      create_restaurant_reservation: {
        Args: {
          p_org_id: string;
          p_location_id: string;
          p_table_id: string | null;
          p_guest_name: string;
          p_guest_phone: string;
          p_party_size: number;
          p_starts_at: string;
          p_duration_minutes: number;
          p_notes: string | null;
          p_created_by: string;
          p_waitlist: boolean;
        };
        Returns: Database["public"]["Tables"]["restaurant_reservations"]["Row"];
      };
      assign_restaurant_reservation_table: {
        Args: {
          p_org_id: string;
          p_reservation_id: string;
          p_table_id: string;
        };
        Returns: Database["public"]["Tables"]["restaurant_reservations"]["Row"];
      };
      get_restaurant_report: {
        Args: {
          p_org_id: string;
          p_location_ids: string[];
          p_start_at: string;
          p_end_at: string;
        };
        Returns: Json;
      };
      get_restaurant_attendance_hours: {
        Args: {
          p_org_id: string;
          p_start_date: string;
          p_end_date: string;
        };
        Returns: Json;
      };
      get_restaurant_labor_hours: {
        Args: {
          p_org_id: string;
          p_start_date: string;
          p_end_date: string;
          p_location_ids: string[];
        };
        Returns: Json;
      };
      get_restaurant_customer_history: {
        Args: {
          p_org_id: string;
          p_location_ids?: string[] | null;
        };
        Returns: Array<{
          customer_id: string;
          visits: number;
          net_spend: number;
          last_activity: string;
        }>;
      };
      receive_restaurant_ingredient_purchase: {
        Args: {
          p_org_id: string;
          p_purchase_order_id: string;
          p_lines: Json;
          p_received_by: string;
        };
        Returns: undefined;
      };
      receive_restaurant_ingredient_purchase_with_accounting: {
        Args: {
          p_org_id: string;
          p_purchase_order_id: string;
          p_lines: Json;
          p_received_by: string;
          p_request_key: string;
        };
        Returns: Array<{
          receipt_id: string;
          amount: number;
          accounting_status: "posted" | "not_configured";
          journal_id: string | null;
        }>;
      };
      record_restaurant_ingredient_supplier_payment: {
        Args: {
          p_org_id: string;
          p_purchase_order_id: string;
          p_amount: number;
          p_payment_date: string;
          p_payment_method: "cash" | "bank";
          p_bank_account_id: string | null;
          p_recorded_by: string;
          p_request_key: string;
        };
        Returns: Array<{
          payment_id: string;
          paid_total: number;
          outstanding: number;
          journal_id: string;
        }>;
      };
      record_restaurant_payment: {
        Args: {
          p_org_id: string;
          p_order_id: string;
          p_amount: number;
          p_payment_method: string;
          p_received_by: string;
        };
        Returns: Database["public"]["Tables"]["restaurant_orders"]["Row"];
      };
      split_restaurant_bill_by_items: {
        Args: {
          p_org_id: string;
          p_order_id: string;
          p_bills: Json;
        };
        Returns: Database["public"]["Tables"]["restaurant_bills"]["Row"][];
      };
      split_restaurant_bill_equally: {
        Args: {
          p_org_id: string;
          p_order_id: string;
          p_share_count: number;
        };
        Returns: Database["public"]["Tables"]["restaurant_bills"]["Row"][];
      };
      record_restaurant_bill_payment: {
        Args: {
          p_org_id: string;
          p_order_id: string;
          p_bill_id: string;
          p_amount: number;
          p_tip_amount: number;
          p_payment_method: string;
          p_received_by: string;
        };
        Returns: Database["public"]["Tables"]["restaurant_orders"]["Row"];
      };
      get_restaurant_pos_payment_accounts: {
        Args: {
          p_org_id: string;
        };
        Returns: Array<{
          id: string;
          name: string;
          account_type: BankAccountType;
        }>;
      };
      education_get_transport_dashboard_summary: {
        Args: {
          p_org_id: string;
          p_branch_ids: string[];
          p_route_ids: string[];
        };
        Returns: Array<{
          route_id: string | null;
          active_assignment_count: number;
          active_route_count: number;
          assigned_students: number;
          total_capacity: number;
          highest_route_name: string | null;
          highest_utilization: number | null;
        }>;
      };
      education_get_fee_aging_page: {
        Args: {
          p_org_id: string;
          p_branch_ids: string[];
          p_academic_year_id: string | null;
          p_as_of_date: string;
          p_limit: number;
          p_offset: number;
        };
        Returns: Array<{
          student_id: string | null;
          branch_id: string | null;
          outstanding_charges: number | null;
          balance: number | null;
          not_due: number | null;
          days_1_to_30: number | null;
          days_31_to_60: number | null;
          days_61_to_90: number | null;
          over_90: number | null;
          total_count: number;
          total_balance: number;
          total_not_due: number;
          total_days_1_to_30: number;
          total_days_31_to_60: number;
          total_days_61_to_90: number;
          total_over_90: number;
        }>;
      };
      education_get_fee_collections_page: {
        Args: {
          p_org_id: string;
          p_branch_ids: string[];
          p_from: string;
          p_to_exclusive: string;
          p_payment_method: string | null;
          p_limit: number;
          p_offset: number;
        };
        Returns: Array<{
          payment_id: string | null;
          charge_id: string | null;
          amount: number | null;
          payment_method: string | null;
          reference: string | null;
          created_at: string | null;
          branch_id: string | null;
          student_id: string | null;
          academic_year_id: string | null;
          description: string | null;
          charge_amount: number | null;
          charge_status: string | null;
          student_number: string | null;
          first_name: string | null;
          last_name: string | null;
          total_count: number;
          total_collected: number;
          totals_by_method: Json;
        }>;
      };
      refund_restaurant_payment: {
        Args: {
          p_org_id: string;
          p_order_id: string;
          p_payment_id: string;
          p_amount: number;
          p_tip_amount: number;
          p_payment_method: string;
          p_received_by: string;
        };
        Returns: Database["public"]["Tables"]["restaurant_orders"]["Row"];
      };
      replace_restaurant_recipe: {
        Args: {
          p_org_id: string;
          p_menu_item_id: string;
          p_ingredients: Json;
        };
        Returns: Database["public"]["Tables"]["restaurant_recipe_ingredients"]["Row"][];
      };
      adjust_restaurant_ingredient_stock: {
        Args: {
          p_org_id: string;
          p_location_id: string;
          p_ingredient_id: string;
          p_quantity_delta: number;
          p_reason: string;
          p_created_by: string;
        };
        Returns: Database["public"]["Tables"]["restaurant_ingredient_stock"]["Row"];
      };
      adjust_restaurant_packaged_item_stock: {
        Args: {
          p_org_id: string;
          p_location_id: string;
          p_menu_item_id: string;
          p_quantity_delta: number;
          p_reason: string;
          p_created_by: string;
        };
        Returns: Database["public"]["Tables"]["restaurant_packaged_item_stock"]["Row"];
      };
      set_restaurant_packaged_item_minimum_stock: {
        Args: {
          p_org_id: string;
          p_location_id: string;
          p_menu_item_id: string;
          p_minimum_quantity: number;
        };
        Returns: Database["public"]["Tables"]["restaurant_packaged_item_stock"]["Row"];
      };
      receive_restaurant_packaged_purchase: {
        Args: {
          p_org_id: string;
          p_purchase_order_id: string;
          p_lines: Json;
          p_received_by: string;
        };
        Returns: Database["public"]["Tables"]["restaurant_packaged_purchase_orders"]["Row"];
      };
      close_restaurant_business_day: {
        Args: {
          p_org_id: string;
          p_location_id: string;
          p_business_date: string;
          p_counted_by_method: Json;
          p_closed_by: string;
        };
        Returns: Database["public"]["Tables"]["restaurant_day_closings"]["Row"];
      };
      get_restaurant_supplier_invoice_aging: {
        Args: {
          p_org_id: string;
          p_location_ids: string[];
        };
        Returns: Array<{
          purchase_order_id: string;
          location_id: string;
          location_name: string;
          supplier_name: string;
          reference: string;
          invoice_reference: string | null;
          due_date: string | null;
          invoice_date: string;
          invoiced_total: number;
          paid_total: number;
          outstanding: number;
          overdue_days: number;
        }>;
      };
      reconcile_restaurant_ingredient_invoice: {
        Args: {
          p_org_id: string;
          p_purchase_order_id: string;
          p_invoice_reference: string | null;
          p_due_date: string | null;
          p_invoice_amount: number | null;
          p_reconciliation_notes: string | null;
          p_recorded_by: string;
        };
        Returns: Array<{
          invoice_amount: number | null;
          received_total: number;
          posted_total: number;
          paid_total: number;
          variance: number | null;
        }>;
      };
      get_restaurant_invoice_reconciliation_history: {
        Args: {
          p_org_id: string;
          p_purchase_order_ids: string[];
          p_per_order_limit?: number;
        };
        Returns: Array<{
          id: string;
          purchase_order_id: string;
          invoice_reference: string | null;
          due_date: string | null;
          invoice_amount: number | null;
          reconciliation_notes: string | null;
          recorded_by: string;
          created_at: string;
        }>;
      };
      get_restaurant_item_margins: {
        Args: {
          p_org_id: string;
          p_location_ids: string[];
          p_start_at: string;
          p_end_at: string;
        };
        Returns: Array<{
          menu_item_id: string;
          item_name: string;
          item_type: string;
          quantity_sold: number;
          sales: number;
          estimated_unit_cost: number;
          estimated_cost: number;
          gross_profit: number;
          margin_percent: number;
        }>;
      };
      transfer_restaurant_packaged_stock: {
        Args: {
          p_org_id: string;
          p_source_location_id: string;
          p_destination_location_id: string;
          p_menu_item_id: string;
          p_quantity: number;
          p_reason: string;
          p_created_by: string;
        };
        Returns: Database["public"]["Tables"]["restaurant_packaged_stock_transfers"]["Row"];
      };
      record_restaurant_packaged_waste: {
        Args: {
          p_org_id: string;
          p_location_id: string;
          p_menu_item_id: string;
          p_quantity: number;
          p_reason: string;
          p_created_by: string;
        };
        Returns: Database["public"]["Tables"]["restaurant_packaged_item_stock"]["Row"];
      };
      record_restaurant_ingredient_waste: {
        Args: {
          p_org_id: string;
          p_location_id: string;
          p_ingredient_id: string;
          p_quantity: number;
          p_reason: string;
          p_created_by: string;
        };
        Returns: Database["public"]["Tables"]["restaurant_ingredient_stock"]["Row"];
      };
      record_restaurant_stocktake: {
        Args: {
          p_org_id: string;
          p_location_id: string;
          p_inventory_type: "ingredient" | "packaged";
          p_counts: Json;
          p_created_by: string;
        };
        Returns: Array<{
          stocktake_id: string;
          item_count: number;
          variance_count: number;
        }>;
      };
      get_restaurant_financial_summary: {
        Args: {
          p_org_id: string;
          p_location_ids: string[];
          p_start_at: string;
          p_end_at: string;
          p_user_id?: string | null;
        };
        Returns: Json;
      };
      apply_product_entitlement_projection: {
        Args: {
          p_organization_id: string;
          p_product_slug: string;
          p_plan_id: string | null;
          p_status: "pending" | "trial" | "active" | "grace" | "suspended" | "expired" | "cancelled";
          p_current_period_start: string | null;
          p_current_period_end: string | null;
          p_trial_ends_at: string | null;
          p_grace_ends_at: string | null;
          p_cancel_at_period_end: boolean;
          p_cancelled_at: string | null;
          p_source: string;
          p_source_version: number;
          p_source_updated_at: string;
          p_organization_status: "active" | "trial" | "pending" | "rejected" | "suspended" | "expired";
          p_registration_state: "pending" | "information_requested" | "approved" | "rejected";
          p_organization_expires_at: string | null;
        };
        Returns: boolean;
      };
      has_product_access: {
        Args: {
          p_organization_id: string;
          p_product_slug: string;
          p_require_write?: boolean;
        };
        Returns: boolean;
      };
      education_create_campus: {
        Args: {
          p_org_id: string;
          p_name: string;
          p_code: string;
          p_address?: string | null;
          p_city?: string | null;
          p_region?: string | null;
          p_country?: string | null;
          p_phone?: string | null;
          p_email?: string | null;
        };
        Returns: string;
      };
      education_update_campus: {
        Args: {
          p_org_id: string;
          p_branch_id: string;
          p_name: string;
          p_code: string;
          p_address: string | null;
          p_city: string | null;
          p_region: string | null;
          p_country: string | null;
          p_phone: string | null;
          p_email: string | null;
          p_administrator_user_id: string | null;
          p_status: string;
        };
        Returns: boolean;
      };
      education_create_accounting_fiscal_year: {
        Args: {
          p_org_id: string;
          p_name: string;
          p_starts_on: string;
          p_ends_on: string;
        };
        Returns: string;
      };
      education_department_save: {
        Args: {
          p_org_id: string;
          p_department_id: string | null;
          p_branch_id: string | null;
          p_name: string;
          p_department_type: string;
          p_is_active: boolean;
        };
        Returns: string;
      };
      education_staff_qualification_save: {
        Args: {
          p_org_id: string;
          p_staff_id: string;
          p_qualification_id: string | null;
          p_qualification: string;
          p_institution: string | null;
          p_field_of_study: string | null;
          p_awarded_on: string | null;
          p_expires_on: string | null;
        };
        Returns: string;
      };
      education_staff_contract_save: {
        Args: {
          p_org_id: string;
          p_staff_id: string;
          p_contract_id: string | null;
          p_contract_type: string;
          p_reference_number: string | null;
          p_position_title: string;
          p_start_on: string;
          p_end_on: string | null;
          p_status: string;
          p_notes: string | null;
        };
        Returns: string;
      };
      education_save_accounting_journal: {
        Args: {
          p_org_id: string;
          p_journal_id: string | null;
          p_branch_id: string | null;
          p_fiscal_year_id: string;
          p_period_id: string;
          p_entry_date: string;
          p_reference: string | null;
          p_description: string;
          p_lines: Json;
        };
        Returns: string;
      };
      education_delete_accounting_account: {
        Args: { p_org_id: string; p_account_id: string };
        Returns: boolean;
      };
      education_get_cash_account_balances: {
        Args: { p_org_id: string; p_account_ids: string[] };
        Returns: Array<{ account_id: string; balance: number }>;
      };
      education_get_dashboard_finance_summary: {
        Args: {
          p_org_id: string;
          p_branch_ids: string[];
          p_from: string;
          p_to_exclusive: string;
          p_include_fees: boolean;
          p_include_expenses: boolean;
        };
        Returns: Array<{
          branch_id: string;
          paid_in_range: number;
          billed_in_range: number;
          paid_against_range_charges: number;
          outstanding: number;
          expenses: number;
        }>;
      };
      education_get_dashboard_attendance_trend: {
        Args: {
          p_org_id: string;
          p_branch_ids: string[];
          p_from: string;
          p_to: string;
        };
        Returns: Array<{
          attendance_date: string;
          total_count: number;
          present_count: number;
        }>;
      };
      education_get_dashboard_student_distribution: {
        Args: {
          p_org_id: string;
          p_branch_ids: string[];
        };
        Returns: Array<{ branch_id: string; student_count: number }>;
      };
      education_get_student_class_position: {
        Args: {
          p_org_id: string;
          p_student_id: string;
        };
        Returns: Array<{
          student_position: number;
          cohort_size: number;
          examination_name: string;
        }>;
      };
      education_get_student_outstanding_balances: {
        Args: {
          p_org_id: string;
          p_branch_ids: string[];
          p_student_ids: string[];
        };
        Returns: Array<{ student_id: string; outstanding: number }>;
      };
      education_get_open_fee_charge_balances: {
        Args: {
          p_org_id: string;
          p_branch_ids: string[];
          p_limit: number;
        };
        Returns: Array<{
          id: string;
          branch_id: string;
          student_id: string;
          description: string;
          amount: number;
          status: string;
          created_at: string;
          paid: number;
          balance: number;
        }>;
      };
      education_get_examination_results_page: {
        Args: {
          p_org_id: string;
          p_examination_id: string;
          p_branch_ids: string[];
          p_status: string | null;
          p_search: string;
          p_limit: number;
          p_offset: number;
        };
        Returns: Array<{
          id: string;
          student_id: string;
          subject_id: string | null;
          subject_name: string;
          score: number;
          maximum_score: number;
          grade: string | null;
          grade_override: string | null;
          status: string;
          student_number: string | null;
          first_name: string | null;
          last_name: string | null;
          total_count: number;
          draft_count: number;
          submitted_count: number;
          approved_count: number;
          published_count: number;
          locked_subject_ids: string[];
        }>;
      };
      education_get_examinations_page: {
        Args: {
          p_org_id: string;
          p_branch_ids: string[];
          p_branch_id: string | null;
          p_academic_year_id: string | null;
          p_status: string | null;
          p_search: string;
          p_limit: number;
          p_offset: number;
        };
        Returns: Array<{
          id: string;
          branch_id: string;
          academic_year_id: string;
          term_id: string | null;
          name: string;
          examination_type: string;
          starts_at: string | null;
          ends_at: string | null;
          status: string;
          academic_year_name: string | null;
          term_name: string | null;
          campus_name: string | null;
          total_count: number;
          scheduled_count: number;
          in_progress_count: number;
          results_pending_count: number;
        }>;
      };
      education_post_accounting_journal: {
        Args: { p_org_id: string; p_journal_id: string };
        Returns: boolean;
      };
      education_save_accounting_source_mapping: {
        Args: {
          p_org_id: string;
          p_branch_id: string;
          p_source_type: string;
          p_source_key: string;
          p_account_id: string | null;
        };
        Returns: boolean;
      };
      education_backfill_accounting_source_journals: {
        Args: {
          p_org_id: string;
          p_branch_id: string;
          p_starts_on: string;
          p_ends_on: string;
        };
        Returns: number;
      };
      education_set_accounting_period_status: {
        Args: {
          p_org_id: string;
          p_period_id: string;
          p_status: string;
          p_reason: string;
        };
        Returns: boolean;
      };
      education_create_accounting_bank_statement: {
        Args: {
          p_org_id: string;
          p_branch_id: string;
          p_account_id: string;
          p_period_starts_on: string;
          p_period_ends_on: string;
          p_opening_balance: number;
          p_closing_balance: number;
          p_lines: Json;
        };
        Returns: string;
      };
      education_match_accounting_bank_line: {
        Args: {
          p_org_id: string;
          p_statement_line_id: string;
          p_journal_line_id: string;
        };
        Returns: boolean;
      };
      education_reconcile_accounting_bank_statement: {
        Args: { p_org_id: string; p_statement_id: string; p_reason: string };
        Returns: boolean;
      };
      education_transition_student_transfer: {
        Args: {
          p_transfer_id: string;
          p_status: string;
        };
        Returns: string;
      };
      education_create_timetable_entry: {
        Args: {
          p_org_id: string;
          p_branch_id: string;
          p_class_id: string;
          p_staff_id: string | null;
          p_academic_year_id: string;
          p_subject_name: string;
          p_weekday: number;
          p_starts_at: string;
          p_ends_at: string;
          p_room?: string | null;
        };
        Returns: string;
      };
      education_set_class_subject: {
        Args: {
          p_org_id: string;
          p_class_id: string;
          p_subject_id: string;
          p_lead_staff_id: string | null;
          p_status: string;
        };
        Returns: string;
      };
      education_update_timetable_entry: {
        Args: {
          p_org_id: string;
          p_entry_id: string;
          p_expected_updated_at: string;
          p_class_id: string;
          p_staff_id: string | null;
          p_weekday: number;
          p_starts_at: string;
          p_ends_at: string;
          p_room: string | null;
        };
        Returns: boolean;
      };
      education_record_lesson_attendance: {
        Args: {
          p_org_id: string;
          p_timetable_entry_id: string;
          p_student_id: string;
          p_attendance_date: string;
          p_status: string;
          p_note: string | null;
        };
        Returns: string;
      };
      education_save_lesson_plan: {
        Args: {
          p_org_id: string;
          p_branch_id: string;
          p_timetable_entry_id: string;
          p_planned_date: string;
          p_topic: string;
          p_objectives: string;
          p_teaching_materials: string | null;
        };
        Returns: string;
      };
      education_submit_lesson_log: {
        Args: {
          p_org_id: string;
          p_lesson_plan_id: string;
          p_topic_covered: string;
          p_syllabus_section: string | null;
          p_teacher_remarks: string | null;
        };
        Returns: string;
      };
      education_review_lesson_log: {
        Args: {
          p_org_id: string;
          p_log_id: string;
          p_supervisor_remarks: string | null;
        };
        Returns: boolean;
      };
      education_get_lesson_planning_page: {
        Args: {
          p_org_id: string;
          p_branch_ids: string[];
          p_from: string;
          p_to: string;
        };
        Returns: Array<{
          plan_id: string;
          branch_id: string;
          timetable_entry_id: string;
          class_id: string;
          subject_name: string;
          planned_date: string;
          topic: string;
          objectives: string;
          teaching_materials: string | null;
          plan_status: "planned" | "completed" | "cancelled";
          log_id: string | null;
          topic_covered: string | null;
          syllabus_section: string | null;
          teacher_remarks: string | null;
          log_status: "submitted" | "reviewed" | null;
          delivered_on: string | null;
          reviewed_at: string | null;
          supervisor_remarks: string | null;
        }>;
      };
      education_schedule_ptm: {
        Args: {
          p_org_id: string;
          p_branch_id: string;
          p_staff_id: string;
          p_student_id: string;
          p_guardian_id: string | null;
          p_starts_at: string;
          p_ends_at: string;
          p_purpose: string | null;
        };
        Returns: string;
      };
      education_guardian_book_ptm: {
        Args: {
          p_org_id: string;
          p_meeting_id: string;
          p_purpose: string | null;
        };
        Returns: boolean;
      };
      education_cancel_ptm: {
        Args: {
          p_org_id: string;
          p_meeting_id: string;
          p_reason: string | null;
        };
        Returns: boolean;
      };
      education_create_discipline_incident: {
        Args: {
          p_org_id: string;
          p_branch_id: string;
          p_student_id: string;
          p_class_id: string | null;
          p_staff_id: string | null;
          p_incident_date: string;
          p_category: string;
          p_severity: string;
          p_title: string;
          p_description: string;
          p_action_taken: string | null;
        };
        Returns: string;
      };
      education_review_discipline_incident: {
        Args: {
          p_org_id: string;
          p_incident_id: string;
          p_status: string;
          p_resolution_note: string | null;
          p_parent_notified: boolean;
        };
        Returns: boolean;
      };
      education_get_discipline_incidents: {
        Args: {
          p_org_id: string;
          p_branch_ids: string[];
          p_search: string | null;
          p_status: string | null;
          p_severity: string | null;
        };
        Returns: Array<{
          incident_id: string;
          branch_id: string;
          student_id: string;
          class_id: string | null;
          staff_id: string | null;
          incident_date: string;
          category: string;
          severity: string;
          title: string;
          description: string;
          action_taken: string | null;
          status: "open" | "under_review" | "resolved" | "closed";
          parent_notified: boolean;
          parent_notified_at: string | null;
          resolution_note: string | null;
          created_at: string;
        }>;
      };
      education_create_support_request: {
        Args: {
          p_org_id: string;
          p_branch_id: string;
          p_request_kind: "helpdesk" | "complaint";
          p_category: string;
          p_priority: "low" | "normal" | "high" | "urgent";
          p_subject: string;
          p_description: string;
          p_requester_name: string;
          p_student_id?: string | null;
        };
        Returns: string;
      };
      education_update_support_request: {
        Args: {
          p_org_id: string;
          p_request_id: string;
          p_status: "open" | "in_progress" | "waiting" | "resolved" | "closed";
          p_assigned_staff_id: string | null;
          p_resolution_note: string | null;
        };
        Returns: boolean;
      };
      education_add_support_response: {
        Args: {
          p_org_id: string;
          p_request_id: string;
          p_message: string;
          p_is_internal: boolean;
        };
        Returns: string;
      };
      education_get_support_requests: {
        Args: {
          p_org_id: string;
          p_branch_ids: string[];
          p_request_kind: "helpdesk" | "complaint" | null;
          p_status: "open" | "in_progress" | "waiting" | "resolved" | "closed" | null;
          p_search: string | null;
        };
        Returns: Array<{
          request_id: string;
          branch_id: string;
          student_id: string | null;
          requester_name: string;
          request_kind: "helpdesk" | "complaint";
          category: string;
          priority: "low" | "normal" | "high" | "urgent";
          subject: string;
          description: string;
          status: "open" | "in_progress" | "waiting" | "resolved" | "closed";
          assigned_staff_id: string | null;
          resolution_note: string | null;
          resolved_at: string | null;
          created_at: string;
        }>;
      };
      education_get_support_responses: {
        Args: {
          p_org_id: string;
          p_request_id: string;
        };
        Returns: Array<{
          response_id: string;
          message: string;
          author_user_id: string | null;
          is_internal: boolean;
          created_at: string;
        }>;
      };
      education_get_guardian_support_requests: {
        Args: Record<string, never>;
        Returns: Array<{
          id: string;
          org_id: string;
          branch_id: string;
          student_id: string | null;
          request_kind: "helpdesk" | "complaint";
          category: string;
          priority: "low" | "normal" | "high" | "urgent";
          subject: string;
          description: string;
          status: "open" | "in_progress" | "waiting" | "resolved" | "closed";
          resolution_note: string | null;
          created_at: string;
          updated_at: string;
        }>;
      };
      education_guardian_submit_support_request: {
        Args: {
          p_org_id: string;
          p_student_id: string;
          p_category: "absence" | "leave_request" | "excursion_consent" | "transport_change" | "medical_update" | "consent" | "other";
          p_subject: string;
          p_description: string;
          p_requester_name: string;
        };
        Returns: string;
      };
      education_guardian_record_student_consent: {
        Args: {
          p_org_id: string;
          p_student_id: string;
          p_consent_type: "excursion" | "transport" | "medical_update" | "photography" | "other";
          p_disclosure_version: string;
          p_decision: "granted" | "denied" | "withdrawn";
          p_signer_name: string;
          p_signer_relationship: string;
          p_evidence_note: string | null;
        };
        Returns: string;
      };
      education_get_guardian_transport: {
        Args: { p_student_id: string };
        Returns: Array<{
          org_id: string;
          branch_id: string;
          route_id: string;
          route_name: string;
          pickup_stop: string;
          dropoff_stop: string;
          starts_on: string;
          ends_on: string | null;
          status: "active" | "ended";
          driver_name: string;
          driver_phone: string | null;
          vehicle_registration: string;
          vehicle_make_model: string;
        }>;
      };
      education_reverse_fee_payment: {
        Args: {
          p_org_id: string;
          p_payment_id: string;
          p_reason: string;
        };
        Returns: string;
      };
      education_get_ptm_list: {
        Args: {
          p_org_id: string;
          p_branch_ids: string[];
          p_from: string;
          p_to: string;
        };
        Returns: Array<{
          meeting_id: string;
          branch_id: string;
          staff_id: string;
          student_id: string;
          guardian_id: string | null;
          starts_at: string;
          ends_at: string;
          status: "scheduled" | "completed" | "cancelled";
          purpose: string | null;
          meeting_note: string | null;
          cancelled_reason: string | null;
        }>;
      };
      education_cancel_timetable_entry: {
        Args: {
          p_org_id: string;
          p_entry_id: string;
          p_expected_updated_at: string;
        };
        Returns: boolean;
      };
      education_save_assessment_components: {
        Args: {
          p_org_id: string;
          p_examination_id: string;
          p_subject_id: string;
          p_components: Json;
        };
        Returns: boolean;
      };
      education_create_result: {
        Args: {
          p_org_id: string;
          p_examination_id: string;
          p_student_id: string;
          p_subject_id: string;
          p_score: number | null;
          p_maximum_score: number | null;
          p_grade_override: string | null;
          p_component_scores: Json;
        };
        Returns: string;
      };
      education_update_draft_result_score: {
        Args: {
          p_org_id: string;
          p_result_id: string;
          p_score: number;
          p_maximum_score: number;
          p_grade_override: string | null;
        };
        Returns: boolean;
      };
      education_update_draft_result_components: {
        Args: {
          p_org_id: string;
          p_result_id: string;
          p_grade_override: string | null;
          p_component_scores: Json;
        };
        Returns: boolean;
      };
      education_promote_student: {
        Args: {
          p_org_id: string;
          p_student_id: string;
          p_source_enrollment_id: string;
          p_destination_class_id: string | null;
          p_action: string;
        };
        Returns: string;
      };
      education_enroll_student_in_class: {
        Args: {
          p_org_id: string;
          p_student_id: string;
          p_class_id: string;
        };
        Returns: string;
      };
      education_archive_class: {
        Args: {
          p_org_id: string;
          p_class_id: string;
        };
        Returns: string;
      };
      education_get_class_enrollment_counts: {
        Args: {
          p_org_id: string;
          p_class_ids: string[];
        };
        Returns: Array<{
          class_id: string;
          active_count: number;
        }>;
      };
      education_student_directory_page: {
        Args: {
          p_org_id: string;
          p_branch_ids: string[];
          p_search: string;
          p_gender: string;
          p_class_id: string | null;
          p_status: string;
          p_page_size: number;
          p_offset: number;
        };
        Returns: Array<{
          student_rows: Json;
          status_counts: Json;
          total_count: number;
        }>;
      };
      education_get_attendance_report_page: {
        Args: {
          p_org_id: string;
          p_branch_ids: string[];
          p_from: string;
          p_to: string;
          p_search: string;
          p_class_id: string | null;
          p_status: string;
          p_page_size: number;
          p_offset: number;
        };
        Returns: Array<{
          attendance_rows: Json;
          status_counts: Json;
          total_count: number;
        }>;
      };
      education_get_report_cards: {
        Args: {
          p_org_id: string;
          p_branch_ids: string[];
          p_term_id: string;
        };
        Returns: Array<{
          report_card_id: string;
          student_id: string;
          branch_id: string;
          status: "draft" | "published";
          teacher_comment: string | null;
          principal_comment: string | null;
          published_at: string | null;
        }>;
      };
      education_acknowledge_report_card: {
        Args: {
          p_org_id: string;
          p_report_card_id: string;
          p_comment?: string | null;
        };
        Returns: boolean;
      };
      education_get_report_card_acknowledgements: {
        Args: {
          p_org_id: string;
          p_branch_ids: string[];
          p_term_id: string;
        };
        Returns: Array<{
          report_card_id: string;
          student_id: string;
          guardian_id: string;
          guardian_name: string;
          comment: string | null;
          acknowledged_at: string;
        }>;
      };
      education_get_published_student_report_cards: {
        Args: {
          p_org_id: string;
          p_student_id: string;
        };
        Returns: Array<{
          term_id: string;
          term_name: string;
          starts_on: string;
          ends_on: string;
          teacher_comment: string | null;
          principal_comment: string | null;
          published_at: string | null;
        }>;
      };
      education_get_published_guardian_report_cards: {
        Args: {
          p_org_id: string;
          p_student_id: string;
        };
        Returns: Array<{
          report_card_id: string;
          term_id: string;
          term_name: string;
          starts_on: string;
          ends_on: string;
          teacher_comment: string | null;
          principal_comment: string | null;
          published_at: string | null;
          acknowledged_at: string | null;
          acknowledgement_comment: string | null;
        }>;
      };
      education_save_report_card: {
        Args: {
          p_org_id: string;
          p_branch_id: string;
          p_term_id: string;
          p_student_id: string;
          p_teacher_comment: string | null;
          p_principal_comment: string | null;
        };
        Returns: string;
      };
      education_publish_report_card: {
        Args: {
          p_org_id: string;
          p_branch_id: string;
          p_term_id: string;
          p_student_id: string;
        };
        Returns: string;
      };
      education_set_academic_year_status: {
        Args: {
          p_org_id: string;
          p_academic_year_id: string;
          p_status: string;
        };
        Returns: string;
      };
      education_create_academic_term: {
        Args: {
          p_org_id: string;
          p_academic_year_id: string;
          p_name: string;
          p_starts_on: string;
          p_ends_on: string;
          p_sequence_number: number;
        };
        Returns: string;
      };
      education_transition_academic_term: {
        Args: {
          p_org_id: string;
          p_term_id: string;
          p_status: string;
        };
        Returns: boolean;
      };
      education_process_admission: {
        Args: {
          p_org_id: string;
          p_admission_id: string;
          p_status: string;
          p_decision_note?: string | null;
          p_student_number?: string | null;
          p_class_id?: string | null;
        };
        Returns: string;
      };
      education_issue_admission_offer: {
        Args: {
          p_org_id: string;
          p_admission_id: string;
          p_expires_on: string;
          p_terms?: string | null;
        };
        Returns: string;
      };
      education_record_student_consent: {
       Args: {
         p_org_id: string;
         p_student_id: string;
         p_consent_type: string;
         p_disclosure_version: string;
         p_decision: string;
         p_signer_name: string;
         p_signer_relationship: string;
         p_evidence_note?: string | null;
       };
       Returns: string;
      };
      education_record_fee_payment: {
        Args: {
          p_org_id: string;
          p_charge_id: string;
          p_amount: number;
          p_payment_method: string;
          p_reference?: string | null;
        };
        Returns: string;
      };
      education_get_fee_charges_page: {
        Args: {
          p_org_id: string;
          p_branch_ids: string[];
          p_academic_year_id: string | null;
          p_limit: number;
          p_offset: number;
        };
        Returns: Array<{
          id: string;
          branch_id: string;
          student_id: string;
          academic_year_id: string;
          description: string;
          amount: number;
          due_on: string | null;
          status: string;
          created_at: string;
          student_number: string | null;
          first_name: string | null;
          last_name: string | null;
          paid: number;
          payment_count: number;
          total_count: number;
        }>;
      };
      education_void_unpaid_fee_charge: {
        Args: {
          p_org_id: string;
          p_charge_id: string;
          p_reason: string;
        };
        Returns: boolean;
      };
      education_apply_fee_schedule: {
        Args: {
          p_org_id: string;
          p_schedule_id: string;
        };
        Returns: number;
      };
      education_archive_fee_schedule: {
        Args: {
          p_org_id: string;
          p_schedule_id: string;
          p_reason: string;
        };
        Returns: boolean;
      };
      education_create_guardian_link: {
        Args: {
          p_org_id: string;
          p_branch_id: string;
          p_student_id: string;
          p_first_name: string;
          p_last_name: string;
          p_email: string | null;
          p_phone: string | null;
          p_relationship: string;
          p_is_primary?: boolean;
        };
        Returns: string;
      };
      education_link_existing_guardian: {
        Args: {
          p_org_id: string;
          p_branch_id: string;
          p_student_id: string;
          p_guardian_id: string;
          p_relationship: string;
        };
        Returns: string;
      };
      education_update_guardian_relationship: {
        Args: {
          p_org_id: string;
          p_relationship_id: string;
          p_first_name: string;
          p_last_name: string;
          p_email: string | null;
          p_phone: string | null;
          p_relationship: string;
          p_is_primary: boolean;
        };
        Returns: boolean;
      };
      education_delete_guardian_relationship: {
        Args: {
          p_org_id: string;
          p_relationship_id: string;
        };
        Returns: boolean;
      };
      education_delete_guardian_profile: {
        Args: {
          p_org_id: string;
          p_guardian_id: string;
        };
        Returns: boolean;
      };
      education_verify_guardian_link: {
        Args: {
          p_org_id: string;
          p_relationship_id: string;
        };
        Returns: boolean;
      };
      education_create_expense: {
        Args: {
          p_org_id: string;
          p_branch_id: string;
          p_category: string;
          p_vendor: string | null;
          p_description: string;
          p_amount: number;
          p_expense_date: string;
          p_reference: string | null;
          p_request_id: string;
        };
        Returns: string;
      };
      education_update_expense: {
        Args: {
          p_org_id: string;
          p_expense_id: string;
          p_category: string;
          p_vendor: string | null;
          p_description: string;
          p_amount: number;
          p_expense_date: string;
          p_reference: string | null;
        };
        Returns: boolean;
      };
      education_delete_expense: {
        Args: {
          p_org_id: string;
          p_expense_id: string;
        };
        Returns: boolean;
      };
      education_review_expense: {
        Args: {
          p_org_id: string;
          p_expense_id: string;
          p_decision: string;
          p_reason?: string | null;
        };
        Returns: boolean;
      };
      education_mark_expense_paid: {
        Args: {
          p_org_id: string;
          p_expense_id: string;
          p_payment_method: string;
          p_paid_on: string;
        };
        Returns: boolean;
      };
      education_library_create_book: {
        Args: {
          p_org_id: string;
          p_branch_id: string;
          p_isbn: string | null;
          p_title: string;
          p_author: string;
          p_publisher: string | null;
          p_category: string;
          p_publication_year: number | null;
          p_copy_count: number;
        };
        Returns: string;
      };
      education_library_issue_copy: {
        Args: {
          p_org_id: string;
          p_branch_id: string;
          p_copy_id: string;
          p_student_id: string;
        };
        Returns: string;
      };
      education_library_renew_loan: {
        Args: { p_org_id: string; p_loan_id: string };
        Returns: boolean;
      };
      education_library_return_loan: {
        Args: { p_org_id: string; p_loan_id: string };
        Returns: boolean;
      };
      education_transport_create_vehicle: {
        Args: {
          p_org_id: string;
          p_branch_id: string;
          p_registration_number: string;
          p_make_model: string;
          p_capacity: number;
        };
        Returns: string;
      };
      education_transport_create_route: {
        Args: {
          p_org_id: string;
          p_branch_id: string;
          p_vehicle_id: string;
          p_name: string;
          p_driver_name: string;
          p_driver_phone: string | null;
          p_stops: string[];
        };
        Returns: string;
      };
      education_transport_assign_student: {
        Args: {
          p_org_id: string;
          p_route_id: string;
          p_student_number: string;
          p_pickup_stop: string;
          p_dropoff_stop: string;
        };
        Returns: string;
      };
      education_transport_end_assignment: {
        Args: { p_org_id: string; p_assignment_id: string };
        Returns: boolean;
      };
      education_transport_set_vehicle_status: {
        Args: { p_org_id: string; p_vehicle_id: string; p_status: string };
        Returns: boolean;
      };
      education_transport_set_route_status: {
        Args: { p_org_id: string; p_route_id: string; p_status: string };
        Returns: boolean;
      };
      education_inventory_create_item: {
        Args: {
          p_org_id: string;
          p_branch_id: string;
          p_sku: string;
          p_name: string;
          p_category: string;
          p_unit: string;
          p_initial_quantity: number;
          p_reorder_level: number;
        };
        Returns: string;
      };
      education_inventory_adjust_stock: {
        Args: {
          p_org_id: string;
          p_item_id: string;
          p_movement_type: string;
          p_quantity: number;
          p_reason: string;
        };
        Returns: string;
      };
      education_assets_create_asset: {
        Args: {
          p_org_id: string;
          p_branch_id: string;
          p_asset_tag: string;
          p_name: string;
          p_category: string;
          p_serial_number: string | null;
          p_purchase_date: string | null;
          p_condition: string;
        };
        Returns: string;
      };
      education_assets_assign_asset: {
        Args: {
          p_org_id: string;
          p_asset_id: string;
          p_assignee_type: string;
          p_assignee_id: string;
        };
        Returns: string;
      };
      education_assets_return_asset: {
        Args: { p_org_id: string; p_assignment_id: string };
        Returns: boolean;
      };
      education_assets_set_status: {
        Args: {
          p_org_id: string;
          p_asset_id: string;
          p_status: string;
          p_condition: string;
        };
        Returns: boolean;
      };
      education_communication_create_draft: {
        Args: {
          p_org_id: string;
          p_branch_id: string;
          p_title: string;
          p_body: string;
          p_audience: string;
        };
        Returns: string;
      };
      education_communication_create_event_draft: {
        Args: {
          p_org_id: string;
          p_branch_id: string;
          p_title: string;
          p_body: string;
          p_audience: string;
          p_event_starts_at: string;
          p_event_ends_at: string;
        };
        Returns: string;
      };
      education_communication_update_draft: {
        Args: {
          p_org_id: string;
          p_communication_id: string;
          p_title: string;
          p_body: string;
          p_audience: string;
        };
        Returns: boolean;
      };
      education_communication_publish: {
        Args: { p_org_id: string; p_communication_id: string };
        Returns: boolean;
      };
      education_notification_set_delivery_preference: {
        Args: {
          p_org_id: string;
          p_channel: string;
          p_enabled: boolean;
        };
        Returns: boolean;
      };
      education_announcement_get_delivery_preferences: {
        Args: Record<PropertyKey, never>;
        Returns: {
          org_id: string;
          organization_name: string;
          email_enabled: boolean;
          sms_enabled: boolean;
        }[];
      };
      education_announcement_delivery_summary: {
        Args: {
          p_org_id: string;
          p_announcement_ids: string[];
        };
        Returns: {
          announcement_id: string;
          channel: string;
          status: string;
          delivery_count: number;
        }[];
      };
      education_announcement_claim_delivery_jobs: {
        Args: {
          p_actor_id: string;
          p_announcement_id: string;
          p_retry_failed?: boolean;
        };
        Returns: {
          delivery_id: string;
          channel: string;
          recipient: string;
          subject: string;
          campus_name: string;
          content: string;
        }[];
      };
      education_announcement_complete_delivery_job: {
        Args: {
          p_actor_id: string;
          p_delivery_id: string;
          p_status: string;
          p_provider: string;
          p_error?: string | null;
        };
        Returns: boolean;
      };
      education_communication_archive: {
        Args: { p_org_id: string; p_communication_id: string };
        Returns: boolean;
      };
      education_get_guardian_communications: {
        Args: Record<PropertyKey, never>;
        Returns: Json;
      };
      education_get_guardian_schedule: {
        Args: { p_student_ids: string[] };
        Returns: Array<{
          org_id: string;
          student_id: string;
          item_type: string;
          item_id: string;
          title: string;
          starts_at: string;
          ends_at: string | null;
          detail: string;
          campus_name: string;
          status: string;
        }>;
      };
      education_get_guardian_contact_profiles: {
        Args: Record<PropertyKey, never>;
        Returns: Array<{
          org_id: string;
          first_name: string;
          last_name: string;
          email: string | null;
          phone: string | null;
        }>;
      };
      education_guardian_update_own_contact: {
        Args: {
          p_org_id: string;
          p_first_name: string;
          p_last_name: string;
          p_email: string | null;
          p_phone: string | null;
        };
        Returns: boolean;
      };
      education_get_student_communications: {
        Args: Record<PropertyKey, never>;
        Returns: Json;
      };
      education_document_register: {
        Args: {
          p_org_id: string;
          p_branch_id: string;
          p_student_id: string | null;
          p_title: string;
          p_category: string;
          p_file_name: string;
          p_content_type: string;
          p_file_size: number;
          p_storage_path: string;
          p_retention_until: string | null;
          p_admission_id?: string | null;
          p_staff_id?: string | null;
        };
        Returns: string;
      };
      education_admission_document_review: {
        Args: {
          p_org_id: string;
          p_document_id: string;
          p_verification_status: string;
          p_note?: string | null;
        };
        Returns: boolean;
      };
      education_document_archive: {
        Args: { p_org_id: string; p_document_id: string };
        Returns: boolean;
      };
      education_document_prepare_download: {
        Args: { p_org_id: string; p_document_id: string };
        Returns: Json;
      };
      education_document_prepare_purge: {
        Args: { p_org_id: string; p_document_id: string };
        Returns: string | null;
      };
      education_document_complete_purge: {
        Args: { p_org_id: string; p_document_id: string };
        Returns: boolean;
      };
      education_notification_mark_read: {
        Args: { p_notification_id: string };
        Returns: boolean;
      };
      education_notification_set_preference: {
        Args: { p_notification_type: string; p_in_app_enabled: boolean };
        Returns: boolean;
      };
      education_record_staff_attendance: {
        Args: {
          p_org_id: string;
          p_branch_id: string;
          p_staff_id: string;
          p_attendance_date: string;
          p_status: string;
          p_note: string | null;
        };
        Returns: string;
      };
      education_staff_leave_request: {
        Args: {
          p_org_id: string;
          p_branch_id: string;
          p_staff_id: string;
          p_leave_type: string;
          p_starts_on: string;
          p_ends_on: string;
          p_reason: string;
        };
        Returns: string;
      };
      education_staff_leave_decide: {
        Args: {
          p_org_id: string;
          p_request_id: string;
          p_decision: string;
          p_decision_note: string | null;
        };
        Returns: boolean;
      };
      education_staff_transfer_request: {
        Args: {
          p_org_id: string;
          p_staff_id: string;
          p_source_branch_id: string;
          p_destination_branch_id: string;
          p_effective_on: string;
          p_reason: string;
        };
        Returns: string;
      };
      education_transition_staff_transfer: {
        Args: { p_transfer_id: string; p_status: string; p_review_note: string | null };
        Returns: boolean;
      };
      education_staff_update_profile: {
        Args: {
          p_org_id: string;
          p_staff_id: string;
          p_first_name: string;
          p_last_name: string;
          p_other_names: string | null;
          p_email: string | null;
          p_phone: string | null;
          p_date_of_birth: string | null;
          p_address: string | null;
          p_emergency_contact_name: string | null;
          p_emergency_contact_phone: string | null;
        };
        Returns: boolean;
      };
      education_staff_link_hrm_employee: {
        Args: {
          p_org_id: string;
          p_staff_id: string;
          p_employee_id: string | null;
        };
        Returns: boolean;
      };
      education_staff_record_employment: {
        Args: {
          p_org_id: string;
          p_staff_id: string;
          p_employment_type: string;
          p_job_title: string;
          p_department_id: string | null;
          p_effective_on: string;
          p_reason: string;
        };
        Returns: string;
      };
      education_get_audit_activity: {
        Args: {
          p_org_id: string;
          p_branch_id: string | null;
          p_search: string | null;
          p_from: string | null;
          p_to: string | null;
          p_limit: number;
          p_offset: number;
        };
        Returns: Array<{
          id: string;
          actor_id: string | null;
          action: string;
          entity_type: string;
          entity_id: string | null;
          metadata: Json;
          created_at: string;
          total_count: number;
        }>;
      };
      education_security_register_visit: {
        Args: {
          p_org_id: string;
          p_branch_id: string;
          p_first_name: string;
          p_last_name: string;
          p_visitor_category: string;
          p_phone: string | null;
          p_email: string | null;
          p_organization_name: string | null;
          p_identification_type: string | null;
          p_identification_reference_masked: string | null;
          p_visit_purpose: string;
          p_host_name: string | null;
          p_department: string | null;
          p_destination: string | null;
          p_expected_arrival_at: string;
          p_expected_departure_at: string | null;
          p_contractor_company: string | null;
          p_work_description: string | null;
          p_work_area: string | null;
          p_equipment_notes: string | null;
          p_work_permit_reference: string | null;
          p_safety_induction_confirmed: boolean;
        };
        Returns: string;
      };
      education_security_review_visit: {
        Args: {
          p_org_id: string;
          p_visit_id: string;
          p_decision: string;
          p_comments?: string | null;
        };
        Returns: boolean;
      };
      education_security_check_in_visit: {
        Args: { p_org_id: string; p_visit_id: string };
        Returns: boolean;
      };
      education_security_check_out_visit: {
        Args: {
          p_org_id: string;
          p_visit_id: string;
          p_exit_location: string | null;
          p_checkout_explanation: string | null;
        };
        Returns: boolean;
      };
      education_security_cancel_visit: {
        Args: {
          p_org_id: string;
          p_visit_id: string;
          p_reason: string;
        };
        Returns: boolean;
      };
      education_security_issue_badge: {
        Args: {
          p_org_id: string;
          p_visit_id: string;
          p_token_hash: string;
        };
        Returns: boolean;
      };
      education_security_verify_badge: {
        Args: {
          p_org_id: string;
          p_visit_id: string;
          p_token_hash: string;
        };
        Returns: boolean;
      };
      education_security_return_badge: {
        Args: {
          p_org_id: string;
          p_visit_id: string;
        };
        Returns: boolean;
      };
      education_security_report_incident: {
        Args: {
          p_org_id: string;
          p_branch_id: string;
          p_category: string;
          p_location: string | null;
          p_occurred_at: string;
          p_description: string;
          p_immediate_action: string | null;
          p_witness_information: string | null;
          p_severity: string;
        };
        Returns: string;
      };
      education_security_update_incident: {
        Args: {
          p_org_id: string;
          p_incident_id: string;
          p_event_type: string;
          p_note: string;
          p_resolution_summary: string | null;
        };
        Returns: boolean;
      };
      education_security_create_restriction: {
        Args: {
          p_org_id: string;
          p_branch_id: string;
          p_person_name: string;
          p_identification_reference_masked: string | null;
          p_authorized_classification: string;
          p_effective_on: string;
          p_review_on: string;
          p_decision_note: string;
        };
        Returns: string;
      };
      education_security_update_restriction: {
        Args: {
          p_org_id: string;
          p_restriction_id: string;
          p_event_type: string;
          p_note: string;
          p_review_on: string | null;
        };
        Returns: boolean;
      };
      education_security_save_approval_setting: {
        Args: {
          p_org_id: string;
          p_branch_id: string;
          p_visitor_category: string;
          p_destination: string;
          p_approval_required: boolean;
        };
        Returns: boolean;
      };
      education_security_record_muster: {
        Args: {
          p_org_id: string;
          p_visit_id: string;
          p_muster_status: string;
          p_muster_location: string | null;
          p_notes: string;
        };
        Returns: string;
      };
      education_security_search_visits: {
        Args: {
          p_org_id: string;
          p_branch_ids: string[];
          p_search: string | null;
          p_limit: number;
          p_offset: number;
        };
        Returns: Array<{
          id: string;
          branch_id: string;
          visitor_id: string;
          visitor_category: string;
          visit_purpose: string;
          host_name: string | null;
          destination: string | null;
          expected_arrival_at: string;
          expected_departure_at: string | null;
          status: string;
          checked_in_at: string | null;
          checked_out_at: string | null;
          work_description: string | null;
          work_area: string | null;
          contractor_company: string | null;
          visitor_first_name: string;
          visitor_last_name: string;
          visitor_reference: string;
          total_count: number;
        }>;
      };
      education_security_list_suppliers: {
        Args: { p_org_id: string; p_branch_ids: string[] };
        Returns: Array<{ id: string; name: string; is_active: boolean }>;
      };
      education_security_link_contractor_supplier: {
        Args: { p_org_id: string; p_visit_id: string; p_supplier_id: string | null };
        Returns: boolean;
      };
      education_security_create_pickup_authorization: {
        Args: {
          p_org_id: string;
          p_branch_id: string;
          p_student_id: string;
          p_authorized_person_name: string;
          p_relationship_to_student: string;
          p_contact_phone: string | null;
          p_identification_reference_masked: string;
          p_valid_from: string;
          p_valid_until: string | null;
          p_authorization_notes: string | null;
          p_guardian_relationship_id: string | null;
        };
        Returns: string;
      };
      education_security_revoke_pickup_authorization: {
        Args: { p_org_id: string; p_authorization_id: string };
        Returns: boolean;
      };
      education_security_verify_pickup: {
        Args: {
          p_org_id: string;
          p_branch_id: string;
          p_student_id: string;
          p_idempotency_key: string;
          p_authorization_id: string | null;
          p_pickup_person_name: string;
          p_identity_checked: boolean;
          p_verification_reference_masked: string | null;
          p_notes: string | null;
          p_emergency_exception: boolean;
        };
        Returns: string;
      };
      education_google_classroom_create_oauth_state: {
        Args: {
          p_org_id: string;
          p_actor_id: string;
          p_state_hash: string;
          p_expires_at: string;
        };
        Returns: boolean;
      };
      education_google_classroom_audit: {
        Args: {
          p_org_id: string;
          p_actor_id: string;
          p_action: string;
          p_metadata?: Json;
        };
        Returns: undefined;
      };
      education_google_classroom_consume_oauth_state: {
        Args: { p_org_id: string; p_actor_id: string; p_state_hash: string };
        Returns: boolean;
      };
      education_google_classroom_store_connection: {
        Args: {
          p_org_id: string;
          p_actor_id: string;
          p_refresh_token_ciphertext: string;
          p_granted_scopes: string[];
        };
        Returns: boolean;
      };
      education_google_classroom_get_connection: {
        Args: { p_org_id: string; p_actor_id: string };
        Returns: Array<{ refresh_token_ciphertext: string; granted_scopes: string[] }>;
      };
      education_google_classroom_disconnect: {
        Args: { p_org_id: string; p_actor_id: string };
        Returns: boolean;
      };
      education_google_classroom_map_course: {
        Args: {
          p_org_id: string;
          p_actor_id: string;
          p_google_course_id: string;
          p_class_id: string;
        };
        Returns: Json;
      };
      education_google_classroom_import_roster: {
        Args: {
          p_org_id: string;
          p_actor_id: string;
          p_google_course_id: string;
          p_student_emails: string[];
        };
        Returns: Json;
      };
      education_google_classroom_audit_preview: {
        Args: {
          p_org_id: string;
          p_actor_id: string;
          p_google_course_id: string;
          p_roster_size: number;
        };
        Returns: undefined;
      };
      education_user_can_view_audit: {
        Args: { target_org_id: string };
        Returns: boolean;
      };
      education_find_auth_user_id_by_email: {
        Args: { p_email: string };
        Returns: string | null;
      };
      education_claim_guardian_account: {
        Args: Record<PropertyKey, never>;
        Returns: number;
      };
      education_get_guardian_portal: {
        Args: Record<PropertyKey, never>;
        Returns: Json;
      };
      education_get_guardian_attendance_history: {
        Args: {
          p_student_ids: string[];
          p_limit_per_student?: number;
        };
        Returns: Array<{
          record_id: string;
          student_id: string;
          attendance_date: string;
          status: string;
          record_type: string;
          detail: string;
        }>;
      };
      education_get_guardian_fee_payment_receipts: {
        Args: {
          p_student_ids?: string[] | null;
          p_payment_id?: string | null;
          p_limit_per_student?: number;
        };
        Returns: Array<{
          payment_id: string;
          org_id: string;
          student_id: string;
          student_name: string;
          school_name: string;
          currency_code: string;
          fee_description: string;
          amount: number;
          payment_method: string;
          reference: string | null;
          paid_at: string;
        }>;
      };
      education_get_guardian_currency_configs: {
        Args: Record<PropertyKey, never>;
        Returns: Array<{
          organization_id: string;
          currency_code: string;
          currency_symbol: string;
          currency_name: string;
          decimal_places: number;
          thousand_separator: string;
          decimal_separator: string;
          currency_position: string;
        }>;
      };
      education_guardian_paystack_create_attempt: {
        Args: { p_user_id: string; p_charge_id: string };
        Returns: Json;
      };
      education_guardian_paystack_claim_initialization: {
        Args: { p_reference: string };
        Returns: Json;
      };
      education_guardian_paystack_release_initialization: {
        Args: { p_reference: string };
        Returns: boolean;
      };
      education_guardian_paystack_save_checkout: {
        Args: { p_reference: string; p_authorization_url: string };
        Returns: boolean;
      };
      education_guardian_paystack_get_attempt: {
        Args: { p_reference: string };
        Returns: Json;
      };
      education_guardian_paystack_mark_failed: {
        Args: { p_reference: string };
        Returns: boolean;
      };
      education_guardian_paystack_record_payment: {
        Args: { p_reference: string; p_amount_minor: number; p_currency: string };
        Returns: string;
      };
      education_guardian_paystack_portal_fees: {
        Args: Record<PropertyKey, never>;
        Returns: Json;
      };
      education_claim_student_account: {
        Args: Record<PropertyKey, never>;
        Returns: number;
      };
      education_get_student_portal: {
        Args: Record<PropertyKey, never>;
        Returns: Json;
      };
      education_claim_teacher_account: {
       Args: Record<PropertyKey, never>;
       Returns: number;
      };
      education_get_teacher_portal: {
       Args: Record<PropertyKey, never>;
       Returns: Json;
      };
      education_teacher_create_assignment: {
        Args: {
          p_org_id: string;
          p_class_id: string;
          p_title: string;
          p_description: string;
          p_due_on: string;
          p_max_score: number;
          p_student_ids: string[];
        };
        Returns: string;
      };
      education_student_submit_assignment: {
        Args: { p_assignment_id: string; p_student_id: string; p_submission_text: string };
        Returns: string;
      };
      education_teacher_request_assignment_revision: {
        Args: { p_submission_id: string; p_note: string };
        Returns: string;
      };
      education_get_assignment_submission_versions: {
        Args: { p_submission_ids: string[] };
        Returns: Array<{
          org_id: string;
          submission_id: string;
          version_number: number;
          submission_text: string;
          submitted_at: string;
          score: number | null;
          feedback: string | null;
          graded_at: string | null;
          revision_requested_at: string | null;
          revision_request_note: string | null;
          recorded_at: string;
        }>;
      };
      education_teacher_grade_assignment_submission: {
        Args: { p_submission_id: string; p_score: number; p_feedback: string };
        Returns: string;
      };
      education_assignment_attachment_register: {
        Args: {
          p_org_id: string;
          p_assignment_id: string;
          p_submission_id: string | null;
          p_student_id: string | null;
          p_kind: string;
          p_file_name: string;
          p_content_type: string;
          p_file_size: number;
          p_storage_path: string;
        };
        Returns: string;
      };
      education_assignment_attachment_prepare_download: {
        Args: { p_attachment_id: string };
        Returns: Json;
      };
      education_reserve_student_ai_request: {
        Args: { p_org_id: string; p_user_id: string; p_student_id: string };
        Returns: boolean;
      };
      education_reserve_teacher_ai_request: {
        Args: { p_org_id: string; p_user_id: string };
        Returns: boolean;
      };
      education_teacher_record_student_attendance: {
       Args: {
         p_org_id: string;
         p_class_id: string;
         p_student_id: string;
         p_attendance_date: string;
         p_status: string;
         p_note?: string | null;
       };
       Returns: string;
      };
      set_organization_product_assignments: {
        Args: {
          p_org_id: string;
          p_user_id: string;
          p_product_slugs: string[];
        };
        Returns: undefined;
      };
      set_organization_product_role_permissions: {
        Args: {
          p_org_id: string;
          p_product_slug: string;
          p_role_key: string;
          p_name: string;
          p_permissions: Json;
        };
        Returns: undefined;
      };
      set_organization_member_product_role: {
        Args: {
          p_org_id: string;
          p_user_id: string;
          p_product_slug: string;
          p_role_key: string;
        };
        Returns: undefined;
      };
    };
    Enums: {
      org_plan: OrgPlan;
      member_role: MemberRole;
      member_status: MemberStatus;
      invoice_status: InvoiceStatus;
      bank_account_type: BankAccountType;
      bank_transaction_type: BankTransactionType;
      sale_status: SaleStatus;
      purchase_status: PurchaseStatus;
      supplier_status: SupplierStatus;
      purchase_return_status: PurchaseReturnStatus;
      expense_status: ExpenseStatus;
      expense_payment_status: ExpensePaymentStatus;
      expense_category_status: ExpenseCategoryStatus;
      attendance_status: AttendanceStatus;
      leave_status: LeaveStatus;
      held_sale_kind: HeldSaleKind;
      customer_account_requirement: CustomerAccountRequirement;
      customer_order_status: CustomerOrderStatus;
    };
    CompositeTypes: Record<string, never>;
  };
}
