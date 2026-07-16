/**
 * Auth server functions for ClaimAI.
 * Handles signup, login, logout, and session management.
 */

import { createServerFn } from "@tanstack/react-start";
import { getDb } from "~/db/index";
import { initializeDatabase } from "~/db/schema";
import { hash, compare } from "bcryptjs";

// Ensure database is initialized
function ensureDb() {
  initializeDatabase();
  return getDb();
}

/**
 * Signup a new practice.
 */
export const signup = createServerFn({ method: "POST" }).handler(
  async ({
    name,
    email,
    password,
    providerCount,
  }: {
    name: string;
    email: string;
    password: string;
    providerCount: number;
  }) => {
    const db = ensureDb();

    // Check if email already exists
    const existing = db
      .prepare("SELECT id FROM practices WHERE email = ?")
      .get(email);
    if (existing) {
      return { success: false, error: "An account with this email already exists." };
    }

    // Hash password
    const passwordHash = await hash(password, 10);

    // Insert practice
    const result = db
      .prepare(
        "INSERT INTO practices (name, email, password_hash, provider_count) VALUES (?, ?, ?, ?)"
      )
      .run(name, email, passwordHash, providerCount);

    if (!result.lastInsertRowid) {
      return { success: false, error: "Failed to create account." };
    }

    // Create session
    const token = crypto.randomUUID();
    const expiresAt = new Date(
      Date.now() + 7 * 24 * 60 * 60 * 1000
    ).toISOString(); // 7 days

    db.prepare(
      "INSERT INTO sessions (practice_id, token, expires_at) VALUES (?, ?, ?)"
    ).run(result.lastInsertRowid, token, expiresAt);

    return {
      success: true,
      token,
      practice: {
        id: result.lastInsertRowid,
        name,
        email,
        tier: "starter",
      },
    };
  }
);

/**
 * Login an existing practice.
 */
export const login = createServerFn({ method: "POST" }).handler(
  async ({
    email,
    password,
  }: {
    email: string;
    password: string;
  }) => {
    const db = ensureDb();

    // Find practice by email
    const practice = db
      .prepare(
        "SELECT id, name, email, password_hash, tier FROM practices WHERE email = ?"
      )
      .get(email) as
      | { id: number; name: string; email: string; password_hash: string; tier: string }
      | undefined;

    if (!practice) {
      return { success: false, error: "Invalid email or password." };
    }

    // Verify password
    const valid = await compare(password, practice.password_hash);
    if (!valid) {
      return { success: false, error: "Invalid email or password." };
    }

    // Create session
    const token = crypto.randomUUID();
    const expiresAt = new Date(
      Date.now() + 7 * 24 * 60 * 60 * 1000
    ).toISOString(); // 7 days

    db.prepare(
      "INSERT INTO sessions (practice_id, token, expires_at) VALUES (?, ?, ?)"
    ).run(practice.id, token, expiresAt);

    return {
      success: true,
      token,
      practice: {
        id: practice.id,
        name: practice.name,
        email: practice.email,
        tier: practice.tier,
      },
    };
  }
);

/**
 * Get the current session from a token.
 */
export const getSession = createServerFn({ method: "GET" }).handler(
  async ({ token }: { token: string }) => {
    if (!token) {
      return { authenticated: false };
    }

    const db = ensureDb();

    const session = db
      .prepare(
        `SELECT s.id, s.practice_id, s.expires_at, p.name, p.email, p.tier
         FROM sessions s
         JOIN practices p ON s.practice_id = p.id
         WHERE s.token = ? AND s.expires_at > datetime('now')`
      )
      .get(token) as
      | { id: number; practice_id: number; expires_at: string; name: string; email: string; tier: string }
      | undefined;

    if (!session) {
      return { authenticated: false };
    }

    return {
      authenticated: true,
      practice: {
        id: session.practice_id,
        name: session.name,
        email: session.email,
        tier: session.tier,
      },
    };
  }
);

/**
 * Logout (delete session).
 */
export const logout = createServerFn({ method: "POST" }).handler(
  async ({ token }: { token: string }) => {
    if (!token) return { success: true };

    const db = ensureDb();
    db.prepare("DELETE FROM sessions WHERE token = ?").run(token);
    return { success: true };
  }
);