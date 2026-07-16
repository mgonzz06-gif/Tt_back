/**
 * Dashboard server functions for ClaimAI.
 * Provides data queries for claims, revenue, and denial metrics.
 */

import { createServerFn } from "@tanstack/react-start";
import { getDb } from "~/db/index";
import { initializeDatabase, seedSampleData } from "~/db/schema";

interface Claim {
  id: number;
  practice_id: number;
  patient_name: string;
  provider_name: string;
  service_date: string;
  filed_date: string;
  amount: number;
  status: string;
  payer_name: string;
  claim_code: string;
  created_at: string;
  updated_at: string;
}

interface Denial {
  id: number;
  claim_id: number;
  patient_name: string;
  provider_name: string;
  amount: number;
  reason_code: string;
  reason_description: string;
  denial_date: string;
  appeal_status: string;
  appeal_deadline: string | null;
  notes: string;
  created_at: string;
}

interface DashboardStats {
  totalRevenue: number;
  pendingClaims: number;
  denialRate: number;
  avgDaysToPayment: number;
  monthlyRevenue: { month: string; revenue: number }[];
}

function ensureDb() {
  initializeDatabase();
  return getDb();
}

/**
 * Get aggregate dashboard statistics for a practice.
 */
export const getDashboardStats = createServerFn({ method: "GET" }).handler(
  async ({ token }: { token: string }) => {
    const db = ensureDb();

    const session = db
      .prepare(
        `SELECT practice_id FROM sessions WHERE token = ? AND expires_at > datetime('now')`
      )
      .get(token) as { practice_id: number } | undefined;

    if (!session) {
      return { error: "Not authenticated" };
    }

    const practiceId = session.practice_id;

    // Seed sample data on first access
    seedSampleData(practiceId);

    // Total revenue this month (from paid claims this month)
    const revenueRow = db
      .prepare(
        `SELECT COALESCE(SUM(amount), 0) as total
         FROM claims
         WHERE practice_id = ? AND status = 'paid'
         AND strftime('%Y-%m', updated_at) = strftime('%Y-%m', 'now')`
      )
      .get(practiceId) as { total: number };

    // Pending claims count
    const pendingRow = db
      .prepare(
        `SELECT COUNT(*) as count
         FROM claims
         WHERE practice_id = ? AND status = 'pending'`
      )
      .get(practiceId) as { count: number };

    // Denial rate
    const totalRow = db
      .prepare(
        `SELECT COUNT(*) as count FROM claims WHERE practice_id = ?`
      )
      .get(practiceId) as { count: number };

    const deniedRow = db
      .prepare(
        `SELECT COUNT(*) as count FROM claims WHERE practice_id = ? AND status = 'denied'`
      )
      .get(practiceId) as { count: number };

    const denialRate =
      totalRow.count > 0
        ? Math.round((deniedRow.count / totalRow.count) * 100)
        : 0;

    // Average days to payment (for paid claims)
    const avgDaysRow = db
      .prepare(
        `SELECT AVG(
           julianday(updated_at) - julianday(filed_date)
         ) as avg_days
         FROM claims
         WHERE practice_id = ? AND status = 'paid' AND updated_at IS NOT NULL`
      )
      .get(practiceId) as { avg_days: number | null };

    const avgDaysToPayment =
      avgDaysRow.avg_days !== null
        ? Math.round(avgDaysRow.avg_days * 10) / 10
        : 0;

    // Monthly revenue for chart (last 6 months)
    const monthlyData = db
      .prepare(
        `SELECT strftime('%Y-%m', updated_at) as month,
                COALESCE(SUM(amount), 0) as revenue
         FROM claims
         WHERE practice_id = ? AND status = 'paid'
           AND updated_at >= date('now', '-6 months')
         GROUP BY strftime('%Y-%m', updated_at)
         ORDER BY month ASC`
      )
      .all(practiceId) as { month: string; revenue: number }[];

    return {
      totalRevenue: revenueRow.total,
      pendingClaims: pendingRow.count,
      denialRate,
      avgDaysToPayment,
      monthlyRevenue: monthlyData,
    };
  }
);

/**
 * Get recent claims for a practice.
 */
export const getRecentClaims = createServerFn({ method: "GET" }).handler(
  async ({ token }: { token: string }) => {
    const db = ensureDb();

    const session = db
      .prepare(
        `SELECT practice_id FROM sessions WHERE token = ? AND expires_at > datetime('now')`
      )
      .get(token) as { practice_id: number } | undefined;

    if (!session) {
      return { error: "Not authenticated" };
    }

    const claims = db
      .prepare(
        `SELECT id, patient_name, provider_name, service_date, filed_date,
                amount, status, payer_name, claim_code, created_at, updated_at
         FROM claims
         WHERE practice_id = ?
         ORDER BY created_at DESC
         LIMIT 10`
      )
      .all(session.practice_id) as Claim[];

    return { claims };
  }
);

/**
 * Get paginated claims list with optional filters.
 */
export const getClaims = createServerFn({ method: "GET" }).handler(
  async ({
    token,
    status,
    dateFrom,
    dateTo,
    page = 1,
    pageSize = 20,
  }: {
    token: string;
    status?: string;
    dateFrom?: string;
    dateTo?: string;
    page?: number;
    pageSize?: number;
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

    const practiceId = session.practice_id;
    const conditions: string[] = ["practice_id = ?"];
    const params: unknown[] = [practiceId];

    if (status && status !== "all") {
      conditions.push("status = ?");
      params.push(status);
    }

    if (dateFrom) {
      conditions.push("service_date >= ?");
      params.push(dateFrom);
    }

    if (dateTo) {
      conditions.push("service_date <= ?");
      params.push(dateTo);
    }

    const whereClause = conditions.join(" AND ");
    const offset = (page - 1) * pageSize;

    // Get total count
    const countRow = db
      .prepare(`SELECT COUNT(*) as count FROM claims WHERE ${whereClause}`)
      .get(...params) as { count: number };

    // Get paginated results
    const claims = db
      .prepare(
        `SELECT id, patient_name, provider_name, service_date, filed_date,
                amount, status, payer_name, claim_code, created_at, updated_at
         FROM claims
         WHERE ${whereClause}
         ORDER BY created_at DESC
         LIMIT ? OFFSET ?`
      )
      .all(...params, pageSize, offset) as Claim[];

    return {
      claims,
      total: countRow.count,
      page,
      pageSize,
      totalPages: Math.ceil(countRow.count / pageSize),
    };
  }
);

/**
 * Get paginated denials list.
 */
export const getDenials = createServerFn({ method: "GET" }).handler(
  async ({
    token,
    page = 1,
    pageSize = 20,
  }: {
    token: string;
    page?: number;
    pageSize?: number;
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

    const practiceId = session.practice_id;
    const offset = (page - 1) * pageSize;

    const countRow = db
      .prepare(
        `SELECT COUNT(*) as count
         FROM denials d
         JOIN claims c ON d.claim_id = c.id
         WHERE c.practice_id = ?`
      )
      .get(practiceId) as { count: number };

    const denials = db
      .prepare(
        `SELECT d.id, d.claim_id, c.patient_name, c.provider_name, c.amount,
                d.reason_code, d.reason_description, d.denial_date,
                d.appeal_status, d.appeal_deadline, d.notes, d.created_at
         FROM denials d
         JOIN claims c ON d.claim_id = c.id
         WHERE c.practice_id = ?
         ORDER BY d.denial_date DESC
         LIMIT ? OFFSET ?`
      )
      .all(practiceId, pageSize, offset) as Denial[];

    return {
      denials,
      total: countRow.count,
      page,
      pageSize,
      totalPages: Math.ceil(countRow.count / pageSize),
    };
  }
);
