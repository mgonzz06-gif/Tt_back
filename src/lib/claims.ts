/**
 * Claim submission server functions for ClaimAI.
 * Handles submitting and managing claims.
 */

import { createServerFn } from "@tanstack/react-start";
import { getDb } from "~/db/index";
import { initializeDatabase } from "~/db/schema";

function ensureDb() {
  initializeDatabase();
  return getDb();
}

export interface ClaimInput {
  // Patient Info
  patient_name: string;
  patient_dob: string;
  patient_member_id: string;
  insurance_provider: string;

  // Service Info
  service_date: string;
  place_of_service: string;
  diagnosis_codes: string; // comma-separated ICD-10 codes
  procedure_codes: string; // comma-separated CPT codes
  modifiers: string;

  // Charges
  amount: number;
  units: number;
  provider_name: string;
  rendering_provider_npi: string;
}

interface ValidationError {
  field: string;
  message: string;
}

function validateClaim(input: ClaimInput): ValidationError[] {
  const errors: ValidationError[] = [];

  if (!input.patient_name || input.patient_name.trim().length < 2) {
    errors.push({ field: "patient_name", message: "Patient name is required (min 2 characters)." });
  }
  if (!input.patient_dob || !/^\d{4}-\d{2}-\d{2}$/.test(input.patient_dob)) {
    errors.push({ field: "patient_dob", message: "Valid date of birth is required (YYYY-MM-DD)." });
  }
  if (!input.insurance_provider || input.insurance_provider.trim().length < 3) {
    errors.push({ field: "insurance_provider", message: "Insurance provider is required." });
  }
  if (!input.provider_name || input.provider_name.trim().length < 2) {
    errors.push({ field: "provider_name", message: "Rendering provider name is required." });
  }
  if (!input.service_date || !/^\d{4}-\d{2}-\d{2}$/.test(input.service_date)) {
    errors.push({ field: "service_date", message: "Valid service date is required (YYYY-MM-DD)." });
  }
  if (!input.diagnosis_codes || input.diagnosis_codes.trim().length < 3) {
    errors.push({ field: "diagnosis_codes", message: "At least one diagnosis code is required." });
  }
  if (!input.procedure_codes || input.procedure_codes.trim().length < 3) {
    errors.push({ field: "procedure_codes", message: "At least one procedure code is required." });
  }
  if (!input.amount || input.amount <= 0) {
    errors.push({ field: "amount", message: "Billed amount must be greater than $0." });
  }
  if (!input.units || input.units < 1) {
    errors.push({ field: "units", message: "Units must be at least 1." });
  }

  return errors;
}

function generateClaimCode(): string {
  const prefix = "CLM";
  const timestamp = Date.now().toString(36).toUpperCase().slice(-4);
  const random = Math.random().toString(36).toUpperCase().slice(2, 6);
  return `${prefix}-${timestamp}${random}`;
}

/**
 * Submit a new claim for the current practice.
 */
export const submitClaim = createServerFn({ method: "POST" }).handler(
  async ({
    token,
    claim,
  }: {
    token: string;
    claim: ClaimInput;
  }) => {
    const db = ensureDb();
    const session = db
      .prepare(
        `SELECT practice_id FROM sessions WHERE token = ? AND expires_at > datetime('now')`
      )
      .get(token) as { practice_id: number } | undefined;

    if (!session) {
      return { success: false, error: "Not authenticated" };
    }

    // Validate
    const errors = validateClaim(claim);
    if (errors.length > 0) {
      return { success: false, errors };
    }

    // Determine initial payer based on insurance provider
    const payerName = claim.insurance_provider;
    const claimCode = generateClaimCode();

    const result = db
      .prepare(
        `INSERT INTO claims (
          practice_id, patient_name, patient_dob, patient_member_id,
          insurance_provider, provider_name, rendering_provider_npi,
          service_date, place_of_service, diagnosis_codes, procedure_codes,
          modifiers, units, amount, status, payer_name, claim_code
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        session.practice_id,
        claim.patient_name.trim(),
        claim.patient_dob,
        claim.patient_member_id.trim(),
        claim.insurance_provider.trim(),
        claim.provider_name.trim(),
        claim.rendering_provider_npi.trim(),
        claim.service_date,
        claim.place_of_service || "11",
        claim.diagnosis_codes.trim(),
        claim.procedure_codes.trim(),
        claim.modifiers.trim(),
        claim.units,
        claim.amount,
        "submitted",
        payerName,
        claimCode
      );

    if (!result.lastInsertRowid) {
      return { success: false, error: "Failed to save claim." };
    }

    return {
      success: true,
      claimId: Number(result.lastInsertRowid),
      claimCode,
    };
  }
);

/**
 * Get a single claim's full details.
 */
export const getClaimDetail = createServerFn({ method: "GET" }).handler(
  async ({
    token,
    claimId,
  }: {
    token: string;
    claimId: number;
  }) => {
    const db = ensureDb();
    const session = db
      .prepare(
        `SELECT practice_id FROM sessions WHERE token = ? AND expires_at > datetime('now')`
      )
      .get(token) as { practice_id: number } | undefined;

    if (!session) {
      return { error: "Not authenticated" };
    }

    const claim = db
      .prepare(
        `SELECT * FROM claims WHERE id = ? AND practice_id = ?`
      )
      .get(claimId, session.practice_id);

    if (!claim) {
      return { error: "Claim not found" };
    }

    return { claim };
  }
);
