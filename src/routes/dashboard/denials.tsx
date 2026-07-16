import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/dashboard/denials")({
  component: DenialsPage,
});

function DenialsPage() {
  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Denials</h1>
        <p className="mt-1 text-sm text-gray-500">
          Track and manage denied claims
        </p>
      </div>

      <div className="rounded-xl border border-gray-200 bg-white p-12">
        <div className="flex flex-col items-center justify-center text-center">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
            <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            No denials to review
          </h3>
          <p className="max-w-sm text-sm text-gray-500">
            When claims are denied, they'll appear here with AI-powered analysis and suggested appeal actions.
          </p>
        </div>
      </div>
    </div>
  );
}