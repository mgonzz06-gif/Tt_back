/**
 * Database connection helper for ClaimAI.
 * Uses bun:sqlite (built into Bun) for local development.
 */

import { Database } from "bun:sqlite";

let dbInstance: Database | null = null;

export function getDb(): Database {
  if (!dbInstance) {
    const dbPath = process.env.DB_PATH || "./claimai.db";
    dbInstance = new Database(dbPath, { create: true });
    // Enable WAL mode for better concurrent performance
    dbInstance.run("PRAGMA journal_mode = WAL");
    // Enable foreign keys
    dbInstance.run("PRAGMA foreign_keys = ON");
  }
  return dbInstance;
}

/**
 * Close the database connection. Useful for testing and cleanup.
 */
export function closeDb() {
  if (dbInstance) {
    dbInstance.close();
    dbInstance = null;
  }
}