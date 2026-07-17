/**
 * AI-powered coding suggestions for ClaimAI.
 * Maps symptoms/diagnosis descriptions to CPT/ICD-10 codes.
 * Currently rule-based mock — designed for easy swap to a real LLM API.
 */

import { createServerFn } from "@tanstack/react-start";
import { getDb } from "~/db/index";
import { initializeDatabase } from "~/db/schema";

export interface CodingSuggestion {
  code: string;
  codeType: "ICD-10" | "CPT";
  description: string;
  confidence: number; // 0-100
}

/**
 * Knowledge base: common symptom/diagnosis keywords mapped to codes.
 * In production, replace with an LLM call (e.g., OpenAI, Anthropic).
 */
const KNOWLEDGE_BASE: Record<string, CodingSuggestion[]> = {
  // Cardiology
  "chest pain": [
    { code: "R07.9", codeType: "ICD-10", description: "Chest pain, unspecified", confidence: 92 },
    { code: "I20.9", codeType: "ICD-10", description: "Angina pectoris, unspecified", confidence: 78 },
    { code: "I25.10", codeType: "ICD-10", description: "Atherosclerotic heart disease", confidence: 65 },
    { code: "99213", codeType: "CPT", description: "Office visit, established patient, level 3", confidence: 90 },
    { code: "99214", codeType: "CPT", description: "Office visit, established patient, level 4", confidence: 75 },
    { code: "93000", codeType: "CPT", description: "Electrocardiogram, routine, with interpretation", confidence: 82 },
  ],
  "hypertension": [
    { code: "I10", codeType: "ICD-10", description: "Essential (primary) hypertension", confidence: 95 },
    { code: "I11.9", codeType: "ICD-10", description: "Hypertensive heart disease without heart failure", confidence: 60 },
    { code: "99213", codeType: "CPT", description: "Office visit, established patient, level 3", confidence: 88 },
    { code: "99214", codeType: "CPT", description: "Office visit, established patient, level 4", confidence: 70 },
  ],
  "shortness of breath": [
    { code: "R06.02", codeType: "ICD-10", description: "Shortness of breath", confidence: 93 },
    { code: "J45.909", codeType: "ICD-10", description: "Unspecified asthma, uncomplicated", confidence: 72 },
    { code: "J44.9", codeType: "ICD-10", description: "Chronic obstructive pulmonary disease, unspecified", confidence: 68 },
    { code: "99214", codeType: "CPT", description: "Office visit, established patient, level 4", confidence: 85 },
    { code: "94010", codeType: "CPT", description: "Spirometry, complete", confidence: 70 },
  ],

  // Respiratory
  "cough": [
    { code: "R05", codeType: "ICD-10", description: "Cough", confidence: 94 },
    { code: "J20.9", codeType: "ICD-10", description: "Acute bronchitis, unspecified", confidence: 80 },
    { code: "J06.9", codeType: "ICD-10", description: "Acute upper respiratory infection, unspecified", confidence: 75 },
    { code: "99213", codeType: "CPT", description: "Office visit, established patient, level 3", confidence: 88 },
    { code: "99202", codeType: "CPT", description: "Office visit, new patient, level 2", confidence: 72 },
  ],
  "sore throat": [
    { code: "J02.9", codeType: "ICD-10", description: "Acute pharyngitis, unspecified", confidence: 94 },
    { code: "J03.90", codeType: "ICD-10", description: "Acute tonsillitis, unspecified", confidence: 76 },
    { code: "J31.2", codeType: "ICD-10", description: "Chronic pharyngitis", confidence: 55 },
    { code: "99213", codeType: "CPT", description: "Office visit, established patient, level 3", confidence: 85 },
    { code: "87880", codeType: "CPT", description: "Strep test, immunoassay", confidence: 82 },
  ],
  "sinus": [
    { code: "J01.90", codeType: "ICD-10", description: "Acute sinusitis, unspecified", confidence: 93 },
    { code: "J32.9", codeType: "ICD-10", description: "Chronic sinusitis, unspecified", confidence: 72 },
    { code: "99213", codeType: "CPT", description: "Office visit, established patient, level 3", confidence: 85 },
    { code: "99202", codeType: "CPT", description: "Office visit, new patient, level 2", confidence: 65 },
  ],

  // Musculoskeletal
  "back pain": [
    { code: "M54.5", codeType: "ICD-10", description: "Low back pain", confidence: 95 },
    { code: "M54.9", codeType: "ICD-10", description: "Dorsalgia, unspecified", confidence: 82 },
    { code: "M51.26", codeType: "ICD-10", description: "Other intervertebral disc displacement, lumbar", confidence: 68 },
    { code: "99213", codeType: "CPT", description: "Office visit, established patient, level 3", confidence: 88 },
    { code: "99214", codeType: "CPT", description: "Office visit, established patient, level 4", confidence: 72 },
    { code: "97110", codeType: "CPT", description: "Therapeutic exercises", confidence: 60 },
  ],
  "knee pain": [
    { code: "M25.569", codeType: "ICD-10", description: "Pain in unspecified knee", confidence: 93 },
    { code: "M17.9", codeType: "ICD-10", description: "Osteoarthritis of knee, unspecified", confidence: 74 },
    { code: "99213", codeType: "CPT", description: "Office visit, established patient, level 3", confidence: 85 },
    { code: "73562", codeType: "CPT", description: "X-ray exam of knee, 3 views", confidence: 78 },
  ],
  "shoulder pain": [
    { code: "M25.519", codeType: "ICD-10", description: "Pain in unspecified shoulder", confidence: 92 },
    { code: "M75.100", codeType: "ICD-10", description: "Rotator cuff tear, unspecified shoulder", confidence: 70 },
    { code: "99213", codeType: "CPT", description: "Office visit, established patient, level 3", confidence: 84 },
    { code: "73030", codeType: "CPT", description: "X-ray exam of shoulder, complete", confidence: 75 },
  ],

  // Endocrine / Metabolic
  "diabetes": [
    { code: "E11.9", codeType: "ICD-10", description: "Type 2 diabetes mellitus without complications", confidence: 93 },
    { code: "E11.65", codeType: "ICD-10", description: "Type 2 diabetes with hyperglycemia", confidence: 72 },
    { code: "E10.9", codeType: "ICD-10", description: "Type 1 diabetes mellitus without complications", confidence: 60 },
    { code: "99214", codeType: "CPT", description: "Office visit, established patient, level 4", confidence: 85 },
    { code: "83036", codeType: "CPT", description: "Hemoglobin A1C test", confidence: 90 },
    { code: "99213", codeType: "CPT", description: "Office visit, established patient, level 3", confidence: 70 },
  ],

  // Gastrointestinal
  "abdominal pain": [
    { code: "R10.9", codeType: "ICD-10", description: "Unspecified abdominal pain", confidence: 94 },
    { code: "R10.84", codeType: "ICD-10", description: "Generalized abdominal pain", confidence: 76 },
    { code: "K21.9", codeType: "ICD-10", description: "Gastro-esophageal reflux disease without esophagitis", confidence: 68 },
    { code: "99213", codeType: "CPT", description: "Office visit, established patient, level 3", confidence: 85 },
    { code: "99214", codeType: "CPT", description: "Office visit, established patient, level 4", confidence: 72 },
    { code: "76700", codeType: "CPT", description: "Ultrasound, abdominal, complete", confidence: 65 },
  ],

  // Neurological
  "headache": [
    { code: "R51", codeType: "ICD-10", description: "Headache", confidence: 94 },
    { code: "G43.909", codeType: "ICD-10", description: "Migraine, unspecified, not intractable", confidence: 80 },
    { code: "G44.209", codeType: "ICD-10", description: "Tension-type headache, unspecified", confidence: 72 },
    { code: "99213", codeType: "CPT", description: "Office visit, established patient, level 3", confidence: 88 },
    { code: "99214", codeType: "CPT", description: "Office visit, established patient, level 4", confidence: 70 },
  ],
  "dizziness": [
    { code: "R42", codeType: "ICD-10", description: "Dizziness and giddiness", confidence: 94 },
    { code: "H81.10", codeType: "ICD-10", description: "Benign paroxysmal vertigo", confidence: 68 },
    { code: "99213", codeType: "CPT", description: "Office visit, established patient, level 3", confidence: 85 },
    { code: "99214", codeType: "CPT", description: "Office visit, established patient, level 4", confidence: 70 },
  ],

  // Dermatology
  "rash": [
    { code: "R21", codeType: "ICD-10", description: "Rash and other nonspecific skin eruption", confidence: 94 },
    { code: "L30.9", codeType: "ICD-10", description: "Dermatitis, unspecified", confidence: 78 },
    { code: "L50.9", codeType: "ICD-10", description: "Urticaria, unspecified", confidence: 65 },
    { code: "99213", codeType: "CPT", description: "Office visit, established patient, level 3", confidence: 85 },
    { code: "99202", codeType: "CPT", description: "Office visit, new patient, level 2", confidence: 68 },
  ],

  // Mental Health
  "anxiety": [
    { code: "F41.9", codeType: "ICD-10", description: "Anxiety disorder, unspecified", confidence: 93 },
    { code: "F41.1", codeType: "ICD-10", description: "Generalized anxiety disorder", confidence: 85 },
    { code: "F43.10", codeType: "ICD-10", description: "Post-traumatic stress disorder, unspecified", confidence: 52 },
    { code: "99214", codeType: "CPT", description: "Office visit, established patient, level 4", confidence: 82 },
    { code: "90837", codeType: "CPT", description: "Psychotherapy, 60 minutes", confidence: 70 },
  ],
  "depression": [
    { code: "F32.9", codeType: "ICD-10", description: "Major depressive disorder, single episode, unspecified", confidence: 93 },
    { code: "F33.9", codeType: "ICD-10", description: "Major depressive disorder, recurrent, unspecified", confidence: 80 },
    { code: "99214", codeType: "CPT", description: "Office visit, established patient, level 4", confidence: 82 },
    { code: "90837", codeType: "CPT", description: "Psychotherapy, 60 minutes", confidence: 72 },
  ],

  // Preventive / Wellness
  "annual physical": [
    { code: "Z00.00", codeType: "ICD-10", description: "Encounter for general adult medical exam without abnormal findings", confidence: 96 },
    { code: "Z00.01", codeType: "ICD-10", description: "Encounter for general adult medical exam with abnormal findings", confidence: 70 },
    { code: "99385", codeType: "CPT", description: "Preventive visit, new patient, 18-39 years", confidence: 78 },
    { code: "99396", codeType: "CPT", description: "Preventive visit, established patient, 40-64 years", confidence: 82 },
    { code: "80061", codeType: "CPT", description: "Lipid panel", confidence: 75 },
  ],
  "wellness check": [
    { code: "Z00.00", codeType: "ICD-10", description: "Encounter for general adult medical exam without abnormal findings", confidence: 94 },
    { code: "99396", codeType: "CPT", description: "Preventive visit, established patient, 40-64 years", confidence: 80 },
    { code: "99385", codeType: "CPT", description: "Preventive visit, new patient, 18-39 years", confidence: 72 },
  ],

  // Urinary
  "uti": [
    { code: "N39.0", codeType: "ICD-10", description: "Urinary tract infection, site not specified", confidence: 96 },
    { code: "R35.0", codeType: "ICD-10", description: "Frequency of micturition", confidence: 60 },
    { code: "99213", codeType: "CPT", description: "Office visit, established patient, level 3", confidence: 85 },
    { code: "81001", codeType: "CPT", description: "Urinalysis, automated, with microscopy", confidence: 88 },
    { code: "87086", codeType: "CPT", description: "Urine culture, bacterial", confidence: 78 },
  ],

  // General / Other
  "fatigue": [
    { code: "R53.83", codeType: "ICD-10", description: "Other fatigue", confidence: 92 },
    { code: "R53.81", codeType: "ICD-10", description: "Other malaise", confidence: 70 },
    { code: "D64.9", codeType: "ICD-10", description: "Anemia, unspecified", confidence: 55 },
    { code: "99213", codeType: "CPT", description: "Office visit, established patient, level 3", confidence: 82 },
    { code: "99214", codeType: "CPT", description: "Office visit, established patient, level 4", confidence: 68 },
  ],
  "fever": [
    { code: "R50.9", codeType: "ICD-10", description: "Fever, unspecified", confidence: 95 },
    { code: "J06.9", codeType: "ICD-10", description: "Acute upper respiratory infection, unspecified", confidence: 75 },
    { code: "99213", codeType: "CPT", description: "Office visit, established patient, level 3", confidence: 85 },
    { code: "99202", codeType: "CPT", description: "Office visit, new patient, level 2", confidence: 70 },
  ],
  "ear pain": [
    { code: "H92.09", codeType: "ICD-10", description: "Otalgia, unspecified ear", confidence: 92 },
    { code: "H66.90", codeType: "ICD-10", description: "Otitis media, unspecified", confidence: 82 },
    { code: "99213", codeType: "CPT", description: "Office visit, established patient, level 3", confidence: 85 },
    { code: "99202", codeType: "CPT", description: "Office visit, new patient, level 2", confidence: 68 },
  ],
  "allergy": [
    { code: "T78.40XA", codeType: "ICD-10", description: "Allergy, unspecified, initial encounter", confidence: 88 },
    { code: "J30.9", codeType: "ICD-10", description: "Allergic rhinitis, unspecified", confidence: 84 },
    { code: "99213", codeType: "CPT", description: "Office visit, established patient, level 3", confidence: 82 },
    { code: "95004", codeType: "CPT", description: "Allergy skin testing, percutaneous", confidence: 68 },
  ],
};

/** Common insurance providers */
const COMMON_INSURANCE_PROVIDERS = [
  "Blue Cross Blue Shield",
  "Aetna",
  "United Healthcare",
  "Cigna",
  "Medicare",
  "Medicaid",
  "Humana",
  "Anthem",
];

/** Place of service codes */
const PLACE_OF_SERVICE_CODES: Record<string, string> = {
  office: "11",
  telehealth: "02",
  home: "12",
  outpatient: "22",
  "urgent care": "20",
};

function findMatches(query: string): CodingSuggestion[] {
  const normalized = query.toLowerCase().trim();
  const results: CodingSuggestion[] = [];
  const seenCodes = new Set<string>();

  // Try exact match first
  for (const [key, suggestions] of Object.entries(KNOWLEDGE_BASE)) {
    if (normalized.includes(key) || key.includes(normalized)) {
      for (const s of suggestions) {
        if (!seenCodes.has(s.code)) {
          seenCodes.add(s.code);
          results.push({ ...s });
        }
      }
    }
  }

  // If no matches, try partial word matching with lower thresholds
  if (results.length === 0) {
    const words = normalized.split(/\s+/);
    for (const word of words) {
      if (word.length < 3) continue;
      for (const [key, suggestions] of Object.entries(KNOWLEDGE_BASE)) {
        if (key.includes(word) || word.includes(key)) {
          for (const s of suggestions) {
            if (!seenCodes.has(s.code)) {
              seenCodes.add(s.code);
              results.push({ ...s, confidence: Math.floor(s.confidence * 0.65) });
            }
          }
        }
      }
    }
  }

  // Sort by confidence descending, ICD-10 first then CPT
  results.sort((a, b) => {
    if (b.confidence !== a.confidence) return b.confidence - a.confidence;
    if (a.codeType === "ICD-10" && b.codeType === "CPT") return -1;
    if (a.codeType === "CPT" && b.codeType === "ICD-10") return 1;
    return 0;
  });

  return results.slice(0, 8);
}

function getPlaceOfServiceCode(description: string): string | null {
  const normalized = description.toLowerCase().trim();
  for (const [key, code] of Object.entries(PLACE_OF_SERVICE_CODES)) {
    if (normalized.includes(key) || key.includes(normalized)) {
      return code;
    }
  }
  return null;
}

function getInsuranceSuggestions(name: string): string[] {
  const normalized = name.toLowerCase().trim();
  return COMMON_INSURANCE_PROVIDERS.filter((p) =>
    p.toLowerCase().includes(normalized)
  ).slice(0, 5);
}

function ensureDb() {
  initializeDatabase();
  return getDb();
}

/**
 * Get AI coding suggestions based on patient symptoms/diagnosis description.
 * Returns suggested CPT and ICD-10 codes with confidence scores.
 */
export const getCodingSuggestions = createServerFn({ method: "POST" }).handler(
  async ({
    token,
    description,
  }: {
    token: string;
    description: string;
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

    if (!description || description.trim().length < 2) {
      return { suggestions: [] };
    }

    const suggestions = findMatches(description);
    return { suggestions };
  }
);

/**
 * Get place of service code from description.
 */
export const lookupPlaceOfService = createServerFn({ method: "POST" }).handler(
  async ({
    token,
    description,
  }: {
    token: string;
    description: string;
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

    const code = getPlaceOfServiceCode(description);
    return { code };
  }
);

/**
 * Get insurance provider name suggestions for autocomplete.
 */
export const insuranceAutocomplete = createServerFn({ method: "POST" }).handler(
  async ({
    token,
    query,
  }: {
    token: string;
    query: string;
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

    if (!query || query.trim().length < 1) {
      return { suggestions: COMMON_INSURANCE_PROVIDERS };
    }

    return { suggestions: getInsuranceSuggestions(query) };
  }
);
