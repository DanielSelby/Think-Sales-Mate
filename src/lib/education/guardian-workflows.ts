import { z } from "zod";

export const guardianSupportCategorySchema = z.enum([
  "absence",
  "leave_request",
  "excursion_consent",
  "transport_change",
  "medical_update",
  "consent",
  "other",
]);

export const guardianSupportRequestInputSchema = z.object({
  orgId: z.string().uuid(),
  studentId: z.string().uuid(),
  category: guardianSupportCategorySchema,
  subject: z.string().trim().min(3).max(160),
  description: z.string().trim().min(3).max(5000),
  requesterName: z.string().trim().min(1).max(160),
}).strict();

export const guardianConsentDecisionSchema = z.enum(["granted", "denied", "withdrawn"]);

export const guardianConsentInputSchema = z.object({
  orgId: z.string().uuid(),
  studentId: z.string().uuid(),
  consentType: z.enum(["excursion", "transport", "medical_update", "photography", "other"]),
  disclosureVersion: z.string().trim().min(1).max(120),
  decision: guardianConsentDecisionSchema,
  signerName: z.string().trim().min(1).max(150),
  signerRelationship: z.string().trim().min(1).max(80),
  evidenceNote: z.string().trim().max(500).optional(),
}).strict();

export const guardianSupportRequestSchema = z.array(z.object({
  id: z.string().uuid(),
  org_id: z.string().uuid(),
  branch_id: z.string().uuid(),
  student_id: z.string().uuid().nullable(),
  request_kind: z.enum(["helpdesk", "complaint"]),
  category: z.string(),
  priority: z.enum(["low", "normal", "high", "urgent"]),
  subject: z.string(),
  description: z.string(),
  status: z.enum(["open", "in_progress", "waiting", "resolved", "closed"]),
  resolution_note: z.string().nullable(),
  created_at: z.string(),
  updated_at: z.string(),
}));

export const guardianSupportResponsesSchema = z.array(z.object({
  response_id: z.string().uuid(),
  message: z.string(),
  author_user_id: z.string().uuid().nullable(),
  is_internal: z.boolean(),
  created_at: z.string(),
}));

export const guardianTransportSchema = z.array(z.object({
  org_id: z.string().uuid(),
  branch_id: z.string().uuid(),
  route_id: z.string().uuid(),
  route_name: z.string(),
  pickup_stop: z.string(),
  dropoff_stop: z.string(),
  starts_on: z.string(),
  ends_on: z.string().nullable(),
  status: z.enum(["active", "ended"]),
  driver_name: z.string(),
  driver_phone: z.string().nullable(),
  vehicle_registration: z.string(),
  vehicle_make_model: z.string(),
}));
