import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { getDashboardStats, getRecentClaims } from "~/lib/dashboard";

interface DashboardStats {
  totalRevenue: number;
  pendingClaims: number;
  denialRate: number;
  avgDaysToPayment: number;
  monthlyRevenue: { month: string; revenue: number }[];
}

interface Claim {
  id: number;
  patient_name: string;
  provider_name: string;
  service_date: string;
  filed_date: string;
  amount: number;
  status: string;
  payer_name: string;
  claim_code: string;
}

export const Route = createFileRoute("/dashboard/")({
  component: DashboardOverview,
});

function DashboardOverview() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recentClaims, setRecentClaims] = useState<Claim[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadData = async () => {
      const token = localStorage.getItem("claimai_token");
      if (!token) {
        navigate({ to: "/login" });
        return;
      }

      try {
        const [statsResult, claimsResult] = await Promise.all([
          getDashboardStats({ token }),
          getRecentClaims({ token }),
        ]);

        if ("error" in statsResult) {
          setError(statsResult.error);
          return;
        }

        setStats(statsResult as DashboardStats);
        setRecentClaims(claimsResult.claims);
      } catch (err) {
        setError("Failed to load dashboard data");
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [navigate]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary-500 border-t-transparent" />
          <p className="text-sm text-gray-500">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <p className="text-red-500 text-sm">{error}</p>
      </div>
    );
  }

  const statusColors: Record<string, string> = {
    pending: "bg-gray-100 text-gray-700",
    submitted: "bg-blue-100 text-blue-700",
    paid: "bg-green-100 text-green-700",
    denied: "bg-red-100 text-red-700",
  };

  const maxRevenue = stats?.monthlyRevenue?.length
    ? Math.max(...stats.monthlyRevenue.map((m) => m.revenue), 1)
    : 1;

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Overview</h1>
        <p className="mt-1 text-sm text-gray-500">
          Your practice's revenue cycle at a glance
        </p>
      </div>

      {/* Stats cards */}
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-gray-200 bg-white p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-50 text-green-600">
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6v12m-3-2.818l.879.659c1.171.879 3.07.879 4.242 0 1.172-.879 1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725 0-1.45-.22-2.003-.659-1.106-.879-1.106-2.303 0-3.182s2.9-.879 4.006 0l.415.33M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-500">Revenue This Month</p>
              <p className="text-2xl font-bold text-gray-900">
                ${stats?.totalRevenue.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-500">Claims Pending</p>
              <p className="text-2xl font-bold text-gray-900">{stats?.pendingClaims}</p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-500">Denial Rate</p>
              <p className="text-2xl font-bold text-gray-900">{stats?.denialRate}%</p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-purple-50 text-purple-600">
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-500">Avg Days to Payment</p>
              <p className="text-2xl font-bold text-gray-900">{stats?.avgDaysToPayment ?? 0}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Revenue Chart + Recent Claims */}
      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        {/* Revenue Chart */}
        <div className="rounded-xl border border-gray-200 bg-white p-6">
          <h3 className="text-base font-semibold text-gray-900 mb-4">Revenue (Last 6 Months)</h3>
          {stats?.monthlyRevenue && stats.monthlyRevenue.length > 0 ? (
            <div className="flex items-end gap-3 h-48 pt-2">
              {stats.monthlyRevenue.map((item) => {
                const height = (item.revenue / maxRevenue) * 100;
                const monthLabel = new Date(item.month + "-02")
                  .toLocaleDateString("en-US", { month: "short", year: "2-digit" });
                return (
                  <div key={item.month} className="flex-1 flex flex-col items-center gap-1">
                    <span className="text-xs font-medium text-gray-500">
                      ${Math.round(item.revenue).toLocaleString()}
                    </span>
                    <div
                      className="w-full rounded-t-md gradient-bg opacity-80 hover:opacity-100 transition-opacity"
                      style={{ height: `${Math.max(height, 4)}%` }}
                    />
                    <span className="text-xs text-gray-400">{monthLabel}</span>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex items-center justify-center h-48 text-sm text-gray-400">
              No revenue data yet
            </div>
          )}
        </div>

        {/* Recent Claims */}
        <div className="rounded-xl border border-gray-200 bg-white p-6">
          <h3 className="text-base font-semibold text-gray-900 mb-4">Recent Claims</h3>
          {recentClaims.length > 0 ? (
            <div className="space-y-3">
              {recentClaims.slice(0, 5).map((claim) => (
                <div
                  key={claim.id}
                  className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-gray-900 truncate">
                      {claim.patient_name}
                    </p>
                    <p className="text-xs text-gray-500">
                      {claim.service_date} · {claim.payer_name}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 ml-4">
                    <span className="text-sm font-semibold text-gray-900">
                      ${claim.amount.toFixed(2)}
                    </span>
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        statusColors[claim.status] || "bg-gray-100 text-gray-700"
                      }`}
                    >
                      {claim.status.charAt(0).toUpperCase() + claim.status.slice(1)}
                    </span>
                  </div>
                </div>
              ))}
              <a
                href="/dashboard/claims"
                className="block mt-2 text-sm font-medium text-primary-600 hover:text-primary-700"
              >
                View all claims →
              </a>
            </div>
          ) : (
            <div className="flex items-center justify-center h-48 text-sm text-gray-400">
              No claims submitted yet. Connect your EHR to get started.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
