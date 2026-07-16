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

  // Create index on token for fast session lookup
  db.run(`
    CREATE INDEX IF NOT EXISTS idx_sessions_token ON sessions(token)
  `);

  // Create index on email for fast login lookup
  db.run(`
    CREATE INDEX IF NOT EXISTS idx_practices_email ON practices(email)
  `);
}