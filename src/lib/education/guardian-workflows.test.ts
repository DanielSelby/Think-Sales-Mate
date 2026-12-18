import { describe, expect, it } from "vitest";
import {
  guardianConsentInputSchema,
  guardianSupportRequestInputSchema,
} from "./guardian-workflows";

describe("guardian Phase 3 workflows", () => {
  it("accepts a linked-student absence request shape", () => {
    expect(guardianSupportRequestInputSchema.safeParse({
      orgId: "00000000-0000-4000-8000-000000000001",
      studentId: "00000000-0000-4000-8000-000000000003",
      category: "absence",
      subject: "Absence notification",
      description: "My child will be absent on Monday due to a medical appointment.",
      requesterName: "Alex Guardian",
    }).success).toBe(true);
  });

  it("rejects unknown support categories and malformed consent decisions", () => {
    expect(guardianSupportRequestInputSchema.safeParse({
      orgId: "not-a-uuid",
      studentId: "00000000-0000-4000-8000-000000000003",
      category: "unknown",
      subject: "Test",
      description: "Test details",
      requesterName: "Alex Guardian",
    }).success).toBe(false);

    expect(guardianConsentInputSchema.safeParse({
      orgId: "00000000-0000-4000-8000-000000000001",
      studentId: "00000000-0000-4000-8000-000000000003",
      consentType: "excursion",
      disclosureVersion: "excursion-policy-2026",
      decision: "approved",
      signerName: "Alex Guardian",
      signerRelationship: "Parent",
    }).success).toBe(false);
  });
});
