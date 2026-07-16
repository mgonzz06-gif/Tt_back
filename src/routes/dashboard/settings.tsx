import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/dashboard/settings")({
  component: SettingsPage,
});

function SettingsPage() {
  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
        <p className="mt-1 text-sm text-gray-500">
          Manage your practice settings and preferences
        </p>
      </div>

      {/* Practice Info */}
      <div className="rounded-xl border border-gray-200 bg-white p-6 mb-6">
        <h3 className="text-base font-semibold text-gray-900 mb-4">
          Practice Information
        </h3>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Practice Name
            </label>
            <input
              type="text"
              className="block w-full max-w-md rounded-xl border border-gray-300 px-4 py-2.5 text-sm text-gray-900 bg-gray-50 cursor-not-allowed"
              placeholder="Your practice name"
              disabled
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Email
            </label>
            <input
              type="email"
              className="block w-full max-w-md rounded-xl border border-gray-300 px-4 py-2.5 text-sm text-gray-900 bg-gray-50 cursor-not-allowed"
              placeholder="you@practice.com"
              disabled
            />
          </div>
        </div>
      </div>

      {/* Billing */}
      <div className="rounded-xl border border-gray-200 bg-white p-6 mb-6">
        <h3 className="text-base font-semibold text-gray-900 mb-4">
          Billing & Plan
        </h3>
        <p className="text-sm text-gray-500 mb-4">
          Manage your subscription and billing information.
        </p>
        <div className="inline-flex items-center gap-2 rounded-full bg-primary-50 px-3 py-1 text-sm font-medium text-primary-700">
          Starter Plan
        </div>
      </div>

      {/* Notifications */}
      <div className="rounded-xl border border-gray-200 bg-white p-6">
        <h3 className="text-base font-semibold text-gray-900 mb-4">
          Notifications
        </h3>
        <p className="text-sm text-gray-500">
          Notification preferences will be available soon.
        </p>
      </div>
    </div>
  );
}