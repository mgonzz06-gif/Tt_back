/**
 * Database schema for ClaimAI.
 * Uses bun:sqlite (built into Bun) for local development.
 */

import { getDb } from "./index";

export function initializeDatabase() {
  const db = getDb();

  db.run(`
    CREATE TABLE IF NOT EXISTS practices (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      provider_count INTEGER NOT NULL DEFAULT 1,
      tier TEXT NOT NULL DEFAULT 'starter',
      stripe_customer_id TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      practice_id INTEGER NOT NULL,
      token TEXT NOT NULL UNIQUE,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (practice_id) REFERENCES practices(id)
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS claims (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      practice_id INTEGER NOT NULL,
      patient_name TEXT NOT NULL,
      patient_dob TEXT DEFAULT '',
      patient_member_id TEXT DEFAULT '',
      insurance_provider TEXT DEFAULT '',
      provider_name TEXT NOT NULL,
      rendering_provider_npi TEXT DEFAULT '',
      service_date TEXT NOT NULL,
      filed_date TEXT NOT NULL DEFAULT (datetime('now')),
      place_of_service TEXT DEFAULT '11',
      diagnosis_codes TEXT DEFAULT '',
      procedure_codes TEXT DEFAULT '',
      modifiers TEXT DEFAULT '',
      units INTEGER NOT NULL DEFAULT 1,
      amount REAL NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','submitted','paid','denied')),
      payer_name TEXT NOT NULL,
      claim_code TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (practice_id) REFERENCES practices(id)
    )
  `);

  // Migration: add columns if they don't exist (for existing DBs)
  const migrator = {
    runMigration: (col: string, def: string) => {
      try {
        db.run(`ALTER TABLE claims ADD COLUMN ${col} ${def}`);
      } catch {
        // column already exists
      }
    },
  };
  migrator.runMigration("patient_dob", "TEXT DEFAULT ''");
  migrator.runMigration("patient_member_id", "TEXT DEFAULT ''");
  migrator.runMigration("insurance_provider", "TEXT DEFAULT ''");
  migrator.runMigration("rendering_provider_npi", "TEXT DEFAULT ''");
  migrator.runMigration("place_of_service", "TEXT DEFAULT '11'");
  migrator.runMigration("diagnosis_codes", "TEXT DEFAULT ''");
  migrator.runMigration("procedure_codes", "TEXT DEFAULT ''");
  migrator.runMigration("modifiers", "TEXT DEFAULT ''");
  migrator.runMigration("units", "INTEGER NOT NULL DEFAULT 1");

  db.run(`
    CREATE TABLE IF NOT EXISTS denials (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      claim_id INTEGER NOT NULL,
      reason_code TEXT NOT NULL,
      reason_description TEXT NOT NULL,
      denial_date TEXT NOT NULL DEFAULT (datetime('now')),
      appeal_status TEXT NOT NULL DEFAULT 'not_appealed' CHECK(appeal_status IN ('not_appealed','appealed','won','lost')),
      appeal_deadline TEXT,
      notes TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (claim_id) REFERENCES claims(id)
    )
  `);

  // Create indexes
  db.run(`CREATE INDEX IF NOT EXISTS idx_sessions_token ON sessions(token)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_practices_email ON practices(email)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_claims_practice_id ON claims(practice_id)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_claims_status ON claims(status)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_denials_claim_id ON denials(claim_id)`);
}

/**
 * Seed sample data for development and testing.
 * Only seeds if the claims table is empty for a practice.
 */
export function seedSampleData(practiceId: number) {
  const db = getDb();

  const existing = db
    .prepare("SELECT COUNT(*) as count FROM claims WHERE practice_id = ?")
    .get(practiceId) as { count: number };

  if (existing.count > 0) return;

  const claimsStmt = db.prepare(`
    INSERT INTO claims (practice_id, patient_name, provider_name, service_date, filed_date, amount, status, payer_name, claim_code)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const d = (offset: number) => {
    const date = new Date(Date.now() + offset * 24 * 60 * 60 * 1000);
    return date.toISOString().split("T")[0];
  };

  const sampleClaims = [
    { patient: "Sarah Johnson", provider: "Dr. Emily Chen", service: d(-60), filed: d(-50), amount: 245.00, status: "paid", payer: "Blue Cross Blue Shield", code: "99213" },
    { patient: "Michael Rodriguez", provider: "Dr. James Wilson", service: d(-50), filed: d(-40), amount: 520.00, status: "paid", payer: "Aetna", code: "99214" },
    { patient: "Emily Thompson", provider: "Dr. Sarah Patel", service: d(-40), filed: d(-30), amount: 180.00, status: "paid", payer: "Cigna", code: "99203" },
    { patient: "David Kim", provider: "Dr. Emily Chen", service: d(-30), filed: d(-28), amount: 350.00, status: "paid", payer: "United Healthcare", code: "99214" },
    { patient: "Lisa Martinez", provider: "Dr. James Wilson", service: d(-25), filed: d(-20), amount: 675.00, status: "paid", payer: "Blue Cross Blue Shield", code: "99215" },
    { patient: "Robert Anderson", provider: "Dr. Sarah Patel", service: d(-20), filed: d(-10), amount: 290.00, status: "submitted", payer: "Medicare", code: "99213" },
    { patient: "Jennifer Taylor", provider: "Dr. Emily Chen", service: d(-15), filed: d(-12), amount: 410.00, status: "submitted", payer: "Aetna", code: "99214" },
    { patient: "William Brown", provider: "Dr. James Wilson", service: d(-12), filed: d(-10), amount: 195.00, status: "submitted", payer: "Cigna", code: "99203" },
    { patient: "Amanda Garcia", provider: "Dr. Sarah Patel", service: d(-10), filed: d(-8), amount: 530.00, status: "submitted", payer: "United Healthcare", code: "99215" },
    { patient: "Kevin Nguyen", provider: "Dr. Emily Chen", service: d(-8), filed: d(-7), amount: 310.00, status: "pending", payer: "Blue Cross Blue Shield", code: "99213" },
    { patient: "Rachel White", provider: "Dr. James Wilson", service: d(-5), filed: d(-4), amount: 445.00, status: "pending", payer: "Medicare", code: "99214" },
    { patient: "Thomas Clark", provider: "Dr. Sarah Patel", service: d(-3), filed: d(-2), amount: 720.00, status: "pending", payer: "Aetna", code: "99215" },
    { patient: "Maria Sanchez", provider: "Dr. Emily Chen", service: d(-25), filed: d(-22), amount: 380.00, status: "denied", payer: "United Healthcare", code: "99214" },
    { patient: "James Johnson", provider: "Dr. James Wilson", service: d(-18), filed: d(-15), amount: 265.00, status: "denied", payer: "Cigna", code: "99213" },
    { patient: "Patricia Moore", provider: "Dr. Sarah Patel", service: d(-14), filed: d(-12), amount: 590.00, status: "denied", payer: "Blue Cross Blue Shield", code: "99215" },
  ];

  const claimIds: number[] = [];
  for (const c of sampleClaims) {
    const result = claimsStmt.run(practiceId, c.patient, c.provider, c.service, c.filed, c.amount, c.status, c.payer, c.code);
    claimIds.push(Number(result.lastInsertRowid));
  }

  // Seed denials for the denied claims
  const denialsStmt = db.prepare(`
    INSERT INTO denials (claim_id, reason_code, reason_description, denial_date, appeal_status, appeal_deadline, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  denialsStmt.run(
    claimIds[12], "CO-45", "Charge exceeds allowed amount. Payment adjusted based on fee schedule.",
    d(-20), "appealed", d(15), "Submitted additional documentation for medical necessity."
  );

  denialsStmt.run(
    claimIds[13], "PR-1", "Deductible amount not met. Patient responsibility applied.",
    d(-15), "appealed", d(5), "Confirmed deductible was met — resubmitting with correct EOB."
  );

  denialsStmt.run(
    claimIds[14], "CO-16", "Claim lacks information needed for adjudication. Additional documentation required.",
    d(-12), "not_appealed", d(25), ""
  );
}
