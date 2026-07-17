import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, useEffect, useCallback } from "react";
import { getCodingSuggestions, type CodingSuggestion } from "~/lib/ai-coding";
import { submitClaim, type ClaimInput } from "~/lib/claims";

export const Route = createFileRoute("/dashboard/claims/new")({
  component: NewClaimPage,
});

const STEPS = [
  { number: 1, label: "Patient Info" },
  { number: 2, label: "Service Info" },
  { number: 3, label: "Charges" },
  { number: 4, label: "Review & Submit" },
];

const PLACE_OF_SERVICE_OPTIONS = [
  { value: "11", label: "11 — Office" },
  { value: "02", label: "02 — Telehealth" },
  { value: "12", label: "12 — Home" },
  { value: "22", label: "22 — Outpatient Hospital" },
  { value: "20", label: "20 — Urgent Care" },
  { value: "21", label: "21 — Inpatient Hospital" },
  { value: "23", label: "23 — Emergency Room" },
];

const COMMON_INSURANCE = [
  "Blue Cross Blue Shield",
  "Aetna",
  "United Healthcare",
  "Cigna",
  "Medicare",
  "Medicaid",
  "Humana",
  "Anthem",
];

// --- Form fields interface ---
interface FormData {
  patient_name: string;
  patient_dob: string;
  patient_member_id: string;
  insurance_provider: string;
  service_date: string;
  place_of_service: string;
  diagnosis_codes: string;
  procedure_codes: string;
  modifiers: string;
  amount: string;
  units: string;
  provider_name: string;
  rendering_provider_npi: string;
}

type FormErrors = Partial<Record<keyof FormData, string>>;

const initialForm: FormData = {
  patient_name: "",
  patient_dob: "",
  patient_member_id: "",
  insurance_provider: "",
  service_date: new Date().toISOString().split("T")[0],
  place_of_service: "11",
  diagnosis_codes: "",
  procedure_codes: "",
  modifiers: "",
  amount: "",
  units: "1",
  provider_name: "",
  rendering_provider_npi: "",
};

function NewClaimPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [form, setForm] = useState<FormData>(initialForm);
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // AI coding state
  const [aiOpen, setAiOpen] = useState(false);
  const [aiQuery, setAiQuery] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiSuggestions, setAiSuggestions] = useState<CodingSuggestion[]>([]);
  const [aiError, setAiError] = useState<string | null>(null);
  const [selectedDiagnoses, setSelectedDiagnoses] = useState<CodingSuggestion[]>([]);
  const [selectedProcedures, setSelectedProcedures] = useState<CodingSuggestion[]>([]);

  // Insurance autocomplete
  const [insuranceQuery, setInsuranceQuery] = useState("");
  const [insuranceOptions, setInsuranceOptions] = useState<string[]>(COMMON_INSURANCE);
  const [showInsuranceDropdown, setShowInsuranceDropdown] = useState(false);

  const updateField = (field: keyof FormData, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => {
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  // --- Validation ---
  const validateStep = useCallback(
    (s: number): FormErrors => {
      const e: FormErrors = {};
      if (s === 1) {
        if (!form.patient_name.trim() || form.patient_name.trim().length < 2)
          e.patient_name = "Patient name is required (min 2 characters).";
        if (!form.patient_dob || !/^\d{4}-\d{2}-\d{2}$/.test(form.patient_dob))
          e.patient_dob = "Valid date of birth is required (YYYY-MM-DD).";
        if (!form.insurance_provider.trim() || form.insurance_provider.trim().length < 3)
          e.insurance_provider = "Insurance provider is required.";
      }
      if (s === 2) {
        if (!form.service_date || !/^\d{4}-\d{2}-\d{2}$/.test(form.service_date))
          e.service_date = "Valid service date is required.";
        if (!form.diagnosis_codes.trim() || form.diagnosis_codes.trim().length < 3)
          e.diagnosis_codes = "At least one diagnosis code (ICD-10) is required.";
        if (!form.procedure_codes.trim() || form.procedure_codes.trim().length < 3)
          e.procedure_codes = "At least one procedure code (CPT) is required.";
      }
      if (s === 3) {
        if (!form.provider_name.trim() || form.provider_name.trim().length < 2)
          e.provider_name = "Rendering provider name is required.";
        const amt = parseFloat(form.amount);
        if (!form.amount || isNaN(amt) || amt <= 0)
          e.amount = "Billed amount must be greater than $0.";
        const units = parseInt(form.units, 10);
        if (!form.units || isNaN(units) || units < 1)
          e.units = "Units must be at least 1.";
      }
      return e;
    },
    [form]
  );

  const handleNext = () => {
    const stepErrors = validateStep(step);
    if (Object.keys(stepErrors).length > 0) {
      setErrors(stepErrors);
      return;
    }
    setErrors({});
    if (step < 4) setStep((s) => s + 1);
  };

  const handlePrev = () => {
    setErrors({});
    if (step > 1) setStep((s) => s - 1);
  };

  // --- AI Coding ---
  const handleAiSearch = async () => {
    const token = localStorage.getItem("claimai_token");
    if (!token || !aiQuery.trim()) return;

    setAiLoading(true);
    setAiError(null);
    try {
      const result = await getCodingSuggestions({ token, description: aiQuery });
      if ("error" in result) {
        setAiError(result.error);
        return;
      }
      setAiSuggestions(result.suggestions);

      if (result.suggestions.length === 0) {
        setAiError("No matching codes found. Try a different description (e.g., 'chest pain', 'annual physical', 'diabetes').");
      }
    } catch {
      setAiError("Failed to get suggestions. Please try again.");
    } finally {
      setAiLoading(false);
    }
  };

  const toggleDiagnosisCode = (suggestion: CodingSuggestion) => {
    if (suggestion.codeType !== "ICD-10") return;
    setSelectedDiagnoses((prev) => {
      const exists = prev.find((s) => s.code === suggestion.code);
      if (exists) return prev.filter((s) => s.code !== suggestion.code);
      return [...prev, suggestion];
    });
  };

  const toggleProcedureCode = (suggestion: CodingSuggestion) => {
    if (suggestion.codeType !== "CPT") return;
    setSelectedProcedures((prev) => {
      const exists = prev.find((s) => s.code === suggestion.code);
      if (exists) return prev.filter((s) => s.code !== suggestion.code);
      return [...prev, suggestion];
    });
  };

  const applyAiCodes = () => {
    const diagCodes = selectedDiagnoses.map((s) => s.code).join(", ");
    const procCodes = selectedProcedures.map((s) => s.code).join(", ");
    if (diagCodes) updateField("diagnosis_codes", diagCodes);
    if (procCodes) updateField("procedure_codes", procCodes);
    setAiOpen(false);
    setAiQuery("");
    setAiSuggestions([]);
    setSelectedDiagnoses([]);
    setSelectedProcedures([]);
  };

  // --- Insurance autocomplete ---
  useEffect(() => {
    if (!insuranceQuery) {
      setInsuranceOptions(COMMON_INSURANCE);
    } else {
      setInsuranceOptions(
        COMMON_INSURANCE.filter((p) =>
          p.toLowerCase().includes(insuranceQuery.toLowerCase())
        )
      );
    }
  }, [insuranceQuery]);

  // --- Submission ---
  const handleSubmit = async () => {
    const token = localStorage.getItem("claimai_token");
    if (!token) {
      navigate({ to: "/login" });
      return;
    }

    setSubmitting(true);
    setSubmitError(null);

    const claimInput: ClaimInput = {
      patient_name: form.patient_name.trim(),
      patient_dob: form.patient_dob,
      patient_member_id: form.patient_member_id.trim(),
      insurance_provider: form.insurance_provider.trim(),
      service_date: form.service_date,
      place_of_service: form.place_of_service,
      diagnosis_codes: form.diagnosis_codes.trim(),
      procedure_codes: form.procedure_codes.trim(),
      modifiers: form.modifiers.trim(),
      amount: parseFloat(form.amount),
      units: parseInt(form.units, 10) || 1,
      provider_name: form.provider_name.trim(),
      rendering_provider_npi: form.rendering_provider_npi.trim(),
    };

    try {
      const result = await submitClaim({ token, claim: claimInput });
      if (result.success) {
        navigate({ to: "/dashboard/claims", search: { submitted: "true" } });
      } else if ("errors" in result && result.errors) {
        const fieldErrors: FormErrors = {};
        for (const e of result.errors) {
          if (e.field in initialForm) {
            fieldErrors[e.field as keyof FormData] = e.message;
          }
        }
        setErrors(fieldErrors);
        setSubmitError("Please fix the errors below.");
        setStep(1); // go back to see errors
      } else {
        setSubmitError(result.error || "Failed to submit claim.");
      }
    } catch {
      setSubmitError("An unexpected error occurred. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const formatAmount = (val: string) => {
    const num = parseFloat(val);
    return isNaN(num) ? "$0.00" : "$" + num.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };

  // --- Render helpers ---
  const inputClass = (field: keyof FormData) =>
    `w-full rounded-lg border px-3 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 ${
      errors[field] ? "border-red-300 bg-red-50" : "border-gray-300 bg-white"
    }`;

  const labelClass = "block text-sm font-medium text-gray-700 mb-1.5";

  return (
    <div className="max-w-3xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <button
          onClick={() => navigate({ to: "/dashboard/claims" })}
          className="mb-4 inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 transition-colors"
        >
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          Back to Claims
        </button>
        <h1 className="text-2xl font-bold text-gray-900">New Claim Submission</h1>
        <p className="mt-1 text-sm text-gray-500">Fill in the details below to submit a new claim.</p>
      </div>

      {/* Progress Steps */}
      <div className="mb-8">
        <nav aria-label="Progress">
          <ol className="flex items-center">
            {STEPS.map((s, i) => (
              <li key={s.number} className={`flex items-center ${i < STEPS.length - 1 ? "flex-1" : ""}`}>
                <div className="flex items-center gap-2">
                  <div
                    className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-semibold transition-colors ${
                      step > s.number
                        ? "bg-primary-600 text-white"
                        : step === s.number
                          ? "bg-primary-600 text-white ring-4 ring-primary-100"
                          : "bg-gray-100 text-gray-500"
                    }`}
                  >
                    {step > s.number ? (
                      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                      </svg>
                    ) : (
                      s.number
                    )}
                  </div>
                  <span
                    className={`hidden sm:block text-sm font-medium ${
                      step >= s.number ? "text-gray-900" : "text-gray-400"
                    }`}
                  >
                    {s.label}
                  </span>
                </div>
                {i < STEPS.length - 1 && (
                  <div
                    className={`mx-2 h-0.5 flex-1 ${
                      step > s.number ? "bg-primary-600" : "bg-gray-200"
                    }`}
                  />
                )}
              </li>
            ))}
          </ol>
        </nav>
      </div>

      {/* Main Card */}
      <div className="rounded-xl border border-gray-200 bg-white shadow-sm">
        {/* Step 1: Patient Info */}
        {step === 1 && (
          <div className="p-6 sm:p-8">
            <h2 className="text-lg font-semibold text-gray-900 mb-6">Patient Information</h2>
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="patient_name" className={labelClass}>
                  Patient Name <span className="text-red-500">*</span>
                </label>
                <input
                  id="patient_name"
                  type="text"
                  placeholder="Full legal name"
                  value={form.patient_name}
                  onChange={(e) => updateField("patient_name", e.target.value)}
                  className={inputClass("patient_name")}
                />
                {errors.patient_name && (
                  <p className="mt-1 text-xs text-red-600">{errors.patient_name}</p>
                )}
              </div>
              <div>
                <label htmlFor="patient_dob" className={labelClass}>
                  Date of Birth <span className="text-red-500">*</span>
                </label>
                <input
                  id="patient_dob"
                  type="date"
                  value={form.patient_dob}
                  onChange={(e) => updateField("patient_dob", e.target.value)}
                  className={inputClass("patient_dob")}
                />
                {errors.patient_dob && (
                  <p className="mt-1 text-xs text-red-600">{errors.patient_dob}</p>
                )}
              </div>
              <div>
                <label htmlFor="patient_member_id" className={labelClass}>
                  Member / Subscriber ID
                </label>
                <input
                  id="patient_member_id"
                  type="text"
                  placeholder="e.g. WXD123456789"
                  value={form.patient_member_id}
                  onChange={(e) => updateField("patient_member_id", e.target.value)}
                  className={inputClass("patient_member_id")}
                />
              </div>
              <div className="sm:col-span-2 relative">
                <label htmlFor="insurance_provider" className={labelClass}>
                  Insurance Provider <span className="text-red-500">*</span>
                </label>
                <input
                  id="insurance_provider"
                  type="text"
                  placeholder="Start typing to see options..."
                  value={form.insurance_provider}
                  onChange={(e) => {
                    updateField("insurance_provider", e.target.value);
                    setInsuranceQuery(e.target.value);
                    setShowInsuranceDropdown(true);
                  }}
                  onFocus={() => setShowInsuranceDropdown(true)}
                  onBlur={() => setTimeout(() => setShowInsuranceDropdown(false), 200)}
                  className={inputClass("insurance_provider")}
                />
                {showInsuranceDropdown && insuranceOptions.length > 0 && (
                  <div className="absolute z-10 mt-1 w-full rounded-lg border border-gray-200 bg-white shadow-lg max-h-48 overflow-y-auto">
                    {insuranceOptions.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        className="w-full px-3 py-2 text-left text-sm text-gray-700 hover:bg-primary-50 hover:text-primary-700 transition-colors"
                        onMouseDown={() => {
                          updateField("insurance_provider", opt);
                          setShowInsuranceDropdown(false);
                        }}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                )}
                {errors.insurance_provider && (
                  <p className="mt-1 text-xs text-red-600">{errors.insurance_provider}</p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Step 2: Service Info */}
        {step === 2 && (
          <div className="p-6 sm:p-8">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-semibold text-gray-900">Service Information</h2>
              <button
                type="button"
                onClick={() => setAiOpen(!aiOpen)}
                className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-all ${
                  aiOpen
                    ? "bg-primary-600 text-white"
                    : "bg-gradient-to-r from-primary-500 to-teal-500 text-white hover:opacity-90"
                }`}
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
                {aiOpen ? "Hide AI Assistant" : "AI Suggest Codes"}
              </button>
            </div>

            {/* AI Coding Panel */}
            {aiOpen && (
              <div className="mb-6 rounded-xl border border-primary-200 bg-gradient-to-br from-primary-50/50 to-teal-50/30 p-5">
                <div className="flex items-center gap-2 mb-3">
                  <span className="text-lg">🤖</span>
                  <h3 className="text-sm font-semibold text-gray-900">AI Coding Assistant</h3>
                  <span className="ml-auto rounded-full bg-primary-100 px-2 py-0.5 text-[10px] font-medium text-primary-700">
                    Demo
                  </span>
                </div>
                <p className="text-xs text-gray-500 mb-4">
                  Describe the patient's symptoms or diagnosis in plain language, and the AI will suggest matching CPT and ICD-10 codes.
                </p>

                <div className="flex gap-2 mb-3">
                  <input
                    type="text"
                    placeholder='e.g. "chest pain and shortness of breath" or "annual physical exam"'
                    value={aiQuery}
                    onChange={(e) => setAiQuery(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleAiSearch()}
                    className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500"
                  />
                  <button
                    type="button"
                    onClick={handleAiSearch}
                    disabled={aiLoading || !aiQuery.trim()}
                    className="rounded-lg bg-primary-600 px-4 py-2 text-sm font-medium text-white hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    {aiLoading ? (
                      <span className="inline-flex items-center gap-1">
                        <span className="h-3 w-3 animate-spin rounded-full border-2 border-white border-t-transparent" />
                        Thinking...
                      </span>
                    ) : (
                      "Search"
                    )}
                  </button>
                </div>

                {aiError && (
                  <p className="mb-3 text-xs text-amber-700 bg-amber-50 rounded-lg px-3 py-2">{aiError}</p>
                )}

                {aiSuggestions.length > 0 && (
                  <div>
                    {/* ICD-10 Suggestions */}
                    {aiSuggestions.filter((s) => s.codeType === "ICD-10").length > 0 && (
                      <div className="mb-4">
                        <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
                          📋 Diagnosis Codes (ICD-10)
                        </h4>
                        <div className="flex flex-wrap gap-2">
                          {aiSuggestions
                            .filter((s) => s.codeType === "ICD-10")
                            .slice(0, 5)
                            .map((s) => {
                              const isSelected = selectedDiagnoses.some((sel) => sel.code === s.code);
                              return (
                                <button
                                  key={s.code}
                                  type="button"
                                  onClick={() => toggleDiagnosisCode(s)}
                                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-all ${
                                    isSelected
                                      ? "bg-primary-600 text-white ring-2 ring-primary-300"
                                      : "bg-white border border-gray-200 text-gray-700 hover:border-primary-300 hover:bg-primary-50"
                                  }`}
                                >
                                  <span className="font-mono font-bold">{s.code}</span>
                                  <span className="text-gray-400">—</span>
                                  <span className="max-w-[160px] truncate">{s.description}</span>
                                  <span className={`ml-0.5 text-[10px] ${isSelected ? "text-primary-100" : "text-gray-400"}`}>
                                    {s.confidence}%
                                  </span>
                                </button>
                              );
                            })}
                        </div>
                      </div>
                    )}

                    {/* CPT Suggestions */}
                    {aiSuggestions.filter((s) => s.codeType === "CPT").length > 0 && (
                      <div className="mb-4">
                        <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
                          ⚕️ Procedure Codes (CPT)
                        </h4>
                        <div className="flex flex-wrap gap-2">
                          {aiSuggestions
                            .filter((s) => s.codeType === "CPT")
                            .slice(0, 5)
                            .map((s) => {
                              const isSelected = selectedProcedures.some((sel) => sel.code === s.code);
                              return (
                                <button
                                  key={s.code}
                                  type="button"
                                  onClick={() => toggleProcedureCode(s)}
                                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-all ${
                                    isSelected
                                      ? "bg-teal-600 text-white ring-2 ring-teal-300"
                                      : "bg-white border border-gray-200 text-gray-700 hover:border-teal-300 hover:bg-teal-50"
                                  }`}
                                >
                                  <span className="font-mono font-bold">{s.code}</span>
                                  <span className="text-gray-400">—</span>
                                  <span className="max-w-[160px] truncate">{s.description}</span>
                                  <span className={`ml-0.5 text-[10px] ${isSelected ? "text-teal-100" : "text-gray-400"}`}>
                                    {s.confidence}%
                                  </span>
                                </button>
                              );
                            })}
                        </div>
                      </div>
                    )}

                    {(selectedDiagnoses.length > 0 || selectedProcedures.length > 0) && (
                      <button
                        type="button"
                        onClick={applyAiCodes}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-primary-600 px-4 py-2 text-xs font-medium text-white hover:bg-primary-700 transition-colors"
                      >
                        <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                        Apply {selectedDiagnoses.length + selectedProcedures.length} Selected Codes
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Manual Code Entry */}
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="service_date" className={labelClass}>
                  Service Date <span className="text-red-500">*</span>
                </label>
                <input
                  id="service_date"
                  type="date"
                  value={form.service_date}
                  onChange={(e) => updateField("service_date", e.target.value)}
                  className={inputClass("service_date")}
                />
                {errors.service_date && (
                  <p className="mt-1 text-xs text-red-600">{errors.service_date}</p>
                )}
              </div>
              <div>
                <label htmlFor="place_of_service" className={labelClass}>
                  Place of Service
                </label>
                <select
                  id="place_of_service"
                  value={form.place_of_service}
                  onChange={(e) => updateField("place_of_service", e.target.value)}
                  className={inputClass("place_of_service")}
                >
                  {PLACE_OF_SERVICE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="diagnosis_codes" className={labelClass}>
                  Diagnosis Codes (ICD-10) <span className="text-red-500">*</span>
                </label>
                <input
                  id="diagnosis_codes"
                  type="text"
                  placeholder="e.g. R07.9, I10"
                  value={form.diagnosis_codes}
                  onChange={(e) => updateField("diagnosis_codes", e.target.value)}
                  className={inputClass("diagnosis_codes")}
                />
                {errors.diagnosis_codes && (
                  <p className="mt-1 text-xs text-red-600">{errors.diagnosis_codes}</p>
                )}
                <p className="mt-1 text-xs text-gray-400">
                  Comma-separated ICD-10 codes. Use the AI assistant above for suggestions.
                </p>
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="procedure_codes" className={labelClass}>
                  Procedure Codes (CPT) <span className="text-red-500">*</span>
                </label>
                <input
                  id="procedure_codes"
                  type="text"
                  placeholder="e.g. 99213, 93000"
                  value={form.procedure_codes}
                  onChange={(e) => updateField("procedure_codes", e.target.value)}
                  className={inputClass("procedure_codes")}
                />
                {errors.procedure_codes && (
                  <p className="mt-1 text-xs text-red-600">{errors.procedure_codes}</p>
                )}
                <p className="mt-1 text-xs text-gray-400">
                  Comma-separated CPT codes. Use the AI assistant above for suggestions.
                </p>
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="modifiers" className={labelClass}>
                  Modifiers
                </label>
                <input
                  id="modifiers"
                  type="text"
                  placeholder="e.g. 25, 59 (optional)"
                  value={form.modifiers}
                  onChange={(e) => updateField("modifiers", e.target.value)}
                  className={inputClass("modifiers")}
                />
                <p className="mt-1 text-xs text-gray-400">Comma-separated modifier codes if applicable.</p>
              </div>
            </div>
          </div>
        )}

        {/* Step 3: Charges */}
        {step === 3 && (
          <div className="p-6 sm:p-8">
            <h2 className="text-lg font-semibold text-gray-900 mb-6">Charges &amp; Provider</h2>
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="amount" className={labelClass}>
                  Billed Amount ($) <span className="text-red-500">*</span>
                </label>
                <input
                  id="amount"
                  type="number"
                  step="0.01"
                  min="0.01"
                  placeholder="0.00"
                  value={form.amount}
                  onChange={(e) => updateField("amount", e.target.value)}
                  className={inputClass("amount")}
                />
                {errors.amount && (
                  <p className="mt-1 text-xs text-red-600">{errors.amount}</p>
                )}
              </div>
              <div>
                <label htmlFor="units" className={labelClass}>
                  Units <span className="text-red-500">*</span>
                </label>
                <input
                  id="units"
                  type="number"
                  min="1"
                  step="1"
                  value={form.units}
                  onChange={(e) => updateField("units", e.target.value)}
                  className={inputClass("units")}
                />
                {errors.units && (
                  <p className="mt-1 text-xs text-red-600">{errors.units}</p>
                )}
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="provider_name" className={labelClass}>
                  Rendering Provider Name <span className="text-red-500">*</span>
                </label>
                <input
                  id="provider_name"
                  type="text"
                  placeholder="e.g. Dr. Emily Chen"
                  value={form.provider_name}
                  onChange={(e) => updateField("provider_name", e.target.value)}
                  className={inputClass("provider_name")}
                />
                {errors.provider_name && (
                  <p className="mt-1 text-xs text-red-600">{errors.provider_name}</p>
                )}
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="rendering_provider_npi" className={labelClass}>
                  Provider NPI
                </label>
                <input
                  id="rendering_provider_npi"
                  type="text"
                  placeholder="10-digit NPI number (optional)"
                  maxLength={10}
                  value={form.rendering_provider_npi}
                  onChange={(e) => updateField("rendering_provider_npi", e.target.value.replace(/\D/g, ""))}
                  className={inputClass("rendering_provider_npi")}
                />
              </div>
            </div>
          </div>
        )}

        {/* Step 4: Review & Submit */}
        {step === 4 && (
          <div className="p-6 sm:p-8">
            <h2 className="text-lg font-semibold text-gray-900 mb-6">Review &amp; Submit</h2>

            {submitError && (
              <div className="mb-6 rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
                {submitError}
              </div>
            )}

            <div className="space-y-5">
              {/* Patient Info Summary */}
              <div className="rounded-lg border border-gray-200 bg-gray-50/50 p-4">
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Patient Information</h3>
                <dl className="grid gap-2 sm:grid-cols-2 text-sm">
                  <div>
                    <dt className="text-gray-500">Name</dt>
                    <dd className="font-medium text-gray-900">{form.patient_name || "—"}</dd>
                  </div>
                  <div>
                    <dt className="text-gray-500">Date of Birth</dt>
                    <dd className="font-medium text-gray-900">{form.patient_dob || "—"}</dd>
                  </div>
                  <div>
                    <dt className="text-gray-500">Member ID</dt>
                    <dd className="font-medium text-gray-900">{form.patient_member_id || "—"}</dd>
                  </div>
                  <div>
                    <dt className="text-gray-500">Insurance</dt>
                    <dd className="font-medium text-gray-900">{form.insurance_provider || "—"}</dd>
                  </div>
                </dl>
              </div>

              {/* Service Info Summary */}
              <div className="rounded-lg border border-gray-200 bg-gray-50/50 p-4">
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Service Information</h3>
                <dl className="grid gap-2 sm:grid-cols-2 text-sm">
                  <div>
                    <dt className="text-gray-500">Service Date</dt>
                    <dd className="font-medium text-gray-900">{form.service_date || "—"}</dd>
                  </div>
                  <div>
                    <dt className="text-gray-500">Place of Service</dt>
                    <dd className="font-medium text-gray-900">
                      {PLACE_OF_SERVICE_OPTIONS.find((o) => o.value === form.place_of_service)?.label || form.place_of_service}
                    </dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-gray-500">Diagnosis Codes (ICD-10)</dt>
                    <dd className="font-mono text-sm font-medium text-primary-700">
                      {form.diagnosis_codes || "—"}
                    </dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-gray-500">Procedure Codes (CPT)</dt>
                    <dd className="font-mono text-sm font-medium text-teal-700">
                      {form.procedure_codes || "—"}
                    </dd>
                  </div>
                  {form.modifiers && (
                    <div className="sm:col-span-2">
                      <dt className="text-gray-500">Modifiers</dt>
                      <dd className="font-medium text-gray-900">{form.modifiers}</dd>
                    </div>
                  )}
                </dl>
              </div>

              {/* Charges Summary */}
              <div className="rounded-lg border border-gray-200 bg-gray-50/50 p-4">
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Charges &amp; Provider</h3>
                <dl className="grid gap-2 sm:grid-cols-2 text-sm">
                  <div>
                    <dt className="text-gray-500">Billed Amount</dt>
                    <dd className="text-lg font-bold text-gray-900">{formatAmount(form.amount)}</dd>
                  </div>
                  <div>
                    <dt className="text-gray-500">Units</dt>
                    <dd className="font-medium text-gray-900">{form.units || "1"}</dd>
                  </div>
                  <div>
                    <dt className="text-gray-500">Provider</dt>
                    <dd className="font-medium text-gray-900">{form.provider_name || "—"}</dd>
                  </div>
                  <div>
                    <dt className="text-gray-500">NPI</dt>
                    <dd className="font-medium text-gray-900">{form.rendering_provider_npi || "—"}</dd>
                  </div>
                </dl>
              </div>

              {/* Confirmation */}
              <div className="flex items-start gap-3 rounded-lg bg-blue-50 border border-blue-200 p-4">
                <svg className="mt-0.5 h-5 w-5 shrink-0 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <p className="text-sm text-blue-800">
                  By submitting this claim, you confirm that all information is accurate and the services were medically necessary.
                  The claim will be filed to <strong>{form.insurance_provider || "the listed payer"}</strong>.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Navigation Buttons */}
        <div className="flex items-center justify-between border-t border-gray-200 px-6 py-4 sm:px-8">
          <button
            type="button"
            onClick={handlePrev}
            disabled={step === 1}
            className="rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            Previous
          </button>

          {step < 4 ? (
            <button
              type="button"
              onClick={handleNext}
              className="rounded-lg bg-primary-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-primary-700 transition-colors"
            >
              Continue
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSubmit}
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-lg gradient-bg px-5 py-2.5 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
            >
              {submitting ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  Submitting...
                </>
              ) : (
                <>
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  Submit Claim
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
