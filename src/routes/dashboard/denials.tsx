import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { getDenials } from "~/lib/dashboard";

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
}

export const Route = createFileRoute("/dashboard/denials")({
  component: DenialsPage,
});

const appealStatusColors: Record<string, string> = {
  not_appealed: "bg-gray-100 text-gray-700",
  appealed: "bg-amber-100 text-amber-700",
  won: "bg-green-100 text-green-700",
  lost: "bg-red-100 text-red-700",
};

const appealStatusLabels: Record<string, string> = {
  not_appealed: "Not Appealed",
  appealed: "Appealed",
  won: "Won",
  lost: "Lost",
};

function DenialsPage() {
  const navigate = useNavigate();
  const [denials, setDenials] = useState<Denial[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const loadDenials = async () => {
    const token = localStorage.getItem("claimai_token");
    if (!token) {
      navigate({ to: "/login" });
      return;
    }

    setLoading(true);
    try {
      const result = await getDenials({ token, page, pageSize: 20 });

      if ("error" in result) {
        setError(result.error);
        return;
      }

      setDenials(result.denials);
      setTotal(result.total);
      setTotalPages(result.totalPages);
    } catch {
      setError("Failed to load denials");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDenials();
  }, [page, navigate]);

  const formatAmount = (amount: number) =>
    "$" + amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const daysUntilDeadline = (deadline: string | null): number | null => {
    if (!deadline) return null;
    const now = new Date();
    const deadlineDate = new Date(deadline);
    const diff = Math.ceil((deadlineDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    return diff;
  };

  return (
    <div>
      <div className="mb-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Denials</h1>
            <p className="mt-1 text-sm text-gray-500">
              Track and manage denied claims
            </p>
          </div>
          <div className="inline-flex items-center gap-2 rounded-full bg-amber-50 px-3 py-1 text-sm font-medium text-amber-700">
            {total} {total === 1 ? "denial" : "denials"}
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center min-h-[300px]">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary-500 border-t-transparent" />
        </div>
      ) : error ? (
        <div className="flex items-center justify-center min-h-[300px]">
          <p className="text-red-500 text-sm">{error}</p>
        </div>
      ) : denials.length === 0 ? (
        <div className="rounded-xl border border-gray-200 bg-white p-12">
          <div className="flex flex-col items-center justify-center text-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
              <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">No denials to review</h3>
            <p className="max-w-sm text-sm text-gray-500">
              When claims are denied, they'll appear here with AI-powered analysis and suggested appeal actions.
            </p>
          </div>
        </div>
      ) : (
        <>
          {/* Denials Table */}
          <div className="rounded-xl border border-gray-200 bg-white overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Patient
                    </th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Reason
                    </th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Denial Date
                    </th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Amount
                    </th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Appeal Status
                    </th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Deadline
                    </th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      AI Analysis
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {denials.map((denial) => {
                    const deadlineDays = daysUntilDeadline(denial.appeal_deadline);
                    return (
                      <tr key={denial.id} className="hover:bg-gray-50 transition-colors">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm font-medium text-gray-900">{denial.patient_name}</div>
                          <div className="text-xs text-gray-500">{denial.provider_name}</div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="text-sm font-medium text-gray-900">{denial.reason_code}</div>
                          <div className="text-xs text-gray-500 max-w-xs truncate">
                            {denial.reason_description}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                          {denial.denial_date}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                          {formatAmount(denial.amount)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                              appealStatusColors[denial.appeal_status] || "bg-gray-100 text-gray-700"
                            }`}
                          >
                            {appealStatusLabels[denial.appeal_status] || denial.appeal_status}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          {denial.appeal_deadline ? (
                            <div className="text-sm">
                              <span className="text-gray-600">{denial.appeal_deadline}</span>
                              {deadlineDays !== null && (
                                <span
                                  className={`ml-1 text-xs ${
                                    deadlineDays < 0
                                      ? "text-red-600"
                                      : deadlineDays <= 7
                                      ? "text-amber-600"
                                      : "text-gray-400"
                                  }`}
                                >
                                  ({deadlineDays < 0 ? "overdue" : `${deadlineDays}d left`})
                                </span>
                              )}
                            </div>
                          ) : (
                            <span className="text-sm text-gray-400">—</span>
                          )}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm">
                          <span className="inline-flex items-center gap-1 text-xs text-gray-400 italic">
                            AI analysis will be available in Phase 2.4
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="mt-6 flex items-center justify-between">
              <p className="text-sm text-gray-500">
                Page {page} of {totalPages}
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Previous
                </button>
                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
