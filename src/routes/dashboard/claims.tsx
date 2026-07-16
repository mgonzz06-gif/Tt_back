import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/dashboard/claims")({
  component: ClaimsPage,
});

function ClaimsPage() {
  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Claims</h1>
        <p className="mt-1 text-sm text-gray-500">
          Manage and track your submitted claims
        </p>
      </div>

      <div className="rounded-xl border border-gray-200 bg-white p-12">
        <div className="flex flex-col items-center justify-center text-center">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
            <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            No claims yet
          </h3>
          <p className="max-w-sm text-sm text-gray-500">
            Once you connect your practice and submit your first claim, you'll be able to track its status here in real-time.
          </p>
        </div>
      </div>
    </div>
  );
}