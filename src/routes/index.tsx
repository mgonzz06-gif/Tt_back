import { createFileRoute } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { readFile } from "node:fs/promises";
import { useState } from "react";

// Read the business name from site.json at request time
const getBusinessName = createServerFn({ method: "GET" }).handler(async () => {
  try {
    const cfg = JSON.parse(await readFile("site.json", "utf8")) as {
      businessName?: string;
    };
    return cfg.businessName?.trim() ?? "";
  } catch {
    return "";
  }
});

export const Route = createFileRoute("/")({
  loader: () => getBusinessName(),
  component: Home,
});

// ─── Navigation ────────────────────────────────────────────────────────

function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);

  const links = [
    { label: "Features", href: "#features" },
    { label: "How It Works", href: "#how-it-works" },
    { label: "Pricing", href: "#pricing" },
  ];

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 border-b border-gray-100 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
        {/* Logo */}
        <a href="#" className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg gradient-bg text-white text-sm font-bold">
            C
          </div>
          <span className="text-xl font-bold text-gray-900">ClaimAI</span>
        </a>

        {/* Desktop links */}
        <div className="hidden items-center gap-8 md:flex">
          {links.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="text-sm font-medium text-gray-600 transition-colors hover:text-primary-600"
            >
              {link.label}
            </a>
          ))}
          <a
            href="/login"
            className="text-sm font-medium text-gray-600 transition-colors hover:text-primary-600"
          >
            Sign In
          </a>
          <a
            href="/signup"
            className="rounded-lg gradient-bg px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:shadow-md hover:opacity-90"
          >
            Get Started
          </a>
        </div>

        {/* Mobile hamburger */}
        <button
          className="md:hidden"
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label="Toggle menu"
        >
          <svg
            className="h-6 w-6 text-gray-700"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            {mobileOpen ? (
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            ) : (
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 6h16M4 12h16M4 18h16"
              />
            )}
          </svg>
        </button>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="border-t border-gray-100 bg-white px-6 pb-6 md:hidden">
          <div className="flex flex-col gap-4 pt-4">
            {links.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="text-sm font-medium text-gray-600 transition-colors hover:text-primary-600"
              >
                {link.label}
              </a>
            ))}
            <a
              href="/login"
              onClick={() => setMobileOpen(false)}
              className="text-sm font-medium text-gray-600 transition-colors hover:text-primary-600"
            >
              Sign In
            </a>
            <a
              href="/signup"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg gradient-bg px-5 py-2.5 text-center text-sm font-semibold text-white shadow-sm"
            >
              Get Started
            </a>
          </div>
        </div>
      )}
    </nav>
  );
}

// ─── Hero Section ──────────────────────────────────────────────────────

function Hero() {
  return (
    <section className="relative overflow-hidden pt-24 pb-20 sm:pt-32 sm:pb-28">
      {/* Background gradient */}
      <div className="absolute inset-0 gradient-bg-light" />
      <div className="absolute top-0 right-0 -mr-40 h-96 w-96 rounded-full bg-primary-100/50 blur-3xl" />
      <div className="absolute bottom-0 left-0 -ml-40 h-96 w-96 rounded-full bg-teal-100/50 blur-3xl" />

      <div className="relative mx-auto max-w-7xl px-6">
        <div className="mx-auto max-w-4xl text-center">
          {/* Badge */}
          <div className="mb-8 inline-flex items-center gap-2 rounded-full border border-primary-200 bg-primary-50 px-4 py-1.5 text-sm font-medium text-primary-700">
            <span className="flex h-2 w-2 rounded-full bg-green-500" />
            AI-Powered Medical Billing
          </div>

          {/* Headline */}
          <h1 className="text-4xl font-extrabold tracking-tight text-gray-900 sm:text-5xl md:text-6xl lg:text-7xl">
            Get Paid Faster.
            <br />
            <span className="gradient-text">Less Denials.</span>
          </h1>

          {/* Subheadline */}
          <p className="mx-auto mt-6 max-w-2xl text-lg text-gray-600 sm:text-xl">
            ClaimAI uses artificial intelligence to automate medical coding, claim
            submission, and denial management. Reduce billing errors by{" "}
            <span className="font-semibold text-primary-600">80%+</span> and cut
            your claim-to-payment cycle from 30+ days to{" "}
            <span className="font-semibold text-primary-600">under 10 days</span>.
            No complex integration required.
          </p>

          {/* CTA Buttons */}
          <div className="mt-10 flex flex-col items-center gap-4 sm:flex-row sm:justify-center">
            <a
              href="#cta"
              className="rounded-xl gradient-bg px-8 py-4 text-base font-semibold text-white shadow-lg transition-all hover:shadow-xl hover:opacity-90 sm:text-lg"
            >
              Get Early Access
            </a>
            <a
              href="#how-it-works"
              className="rounded-xl border border-gray-300 bg-white px-8 py-4 text-base font-semibold text-gray-700 shadow-sm transition-all hover:bg-gray-50 hover:shadow-md sm:text-lg"
            >
              See How It Works
            </a>
          </div>

          {/* Social proof */}
          <div className="mt-12 flex flex-col items-center gap-2 text-sm text-gray-500">
            <div className="flex -space-x-2">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-primary-100 text-xs font-medium text-primary-700"
                >
                  {["JD", "MK", "AL", "TR"][i - 1]}
                </div>
              ))}
            </div>
            <p>
              <span className="font-semibold text-gray-700">200+</span> medical
              practices on the waitlist
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

// ─── Problem / Solution ────────────────────────────────────────────────

function ProblemSolution() {
  const problems = [
    {
      title: "30+ days to get paid",
      description:
        "Manual claim processing is slow. Each claim bounces between your staff and payers, extending the revenue cycle.",
    },
    {
      title: "Costly coding errors",
      description:
        "Up to 30% of claims are denied due to coding errors, costing your practice thousands in lost revenue and rework.",
    },
    {
      title: "Staff burnout",
      description:
        "Your clinical staff spends hours on administrative work instead of patient care. Billing staff are overwhelmed by denial management.",
    },
  ];

  const solutions = [
    {
      title: "Paid in under 10 days",
      description:
        "AI-powered claim scrubbing catches errors before submission. First-pass acceptance rate exceeds 95%.",
    },
    {
      title: "80% fewer errors",
      description:
        "Our AI suggests the right codes from clinical notes, reducing denials and maximizing legitimate reimbursement.",
    },
    {
      title: "Automated workflow",
      description:
        "ClaimAI handles submission, tracking, and denial appeals — freeing your team to focus on patients.",
    },
  ];

  return (
    <section className="py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-6">
        {/* Section header */}
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
            Billing is the hardest part of running a practice
          </h2>
          <p className="mt-4 text-lg text-gray-600">
            ClaimAI turns your biggest headache into your biggest advantage.
          </p>
        </div>

        {/* Problem vs Solution grid */}
        <div className="mt-16 grid gap-8 lg:grid-cols-2">
          {/* Problems */}
          <div>
            <h3 className="mb-6 text-xl font-semibold text-red-600">
              The Old Way
            </h3>
            <div className="space-y-6">
              {problems.map((item) => (
                <div
                  key={item.title}
                  className="rounded-xl border border-red-100 bg-red-50/50 p-6"
                >
                  <div className="mb-2 flex items-center gap-2">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-red-100 text-sm text-red-600">
                      ✕
                    </span>
                    <h4 className="font-semibold text-gray-900">
                      {item.title}
                    </h4>
                  </div>
                  <p className="text-sm text-gray-600">{item.description}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Solutions */}
          <div>
            <h3 className="mb-6 text-xl font-semibold text-teal-600">
              With ClaimAI
            </h3>
            <div className="space-y-6">
              {solutions.map((item) => (
                <div
                  key={item.title}
                  className="rounded-xl border border-teal-100 bg-teal-50/50 p-6"
                >
                  <div className="mb-2 flex items-center gap-2">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-teal-100 text-sm text-teal-600">
                      ✓
                    </span>
                    <h4 className="font-semibold text-gray-900">
                      {item.title}
                    </h4>
                  </div>
                  <p className="text-sm text-gray-600">{item.description}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

// ─── Features ──────────────────────────────────────────────────────────

function Features() {
  const features = [
    {
      icon: (
        <svg
          className="h-6 w-6 text-primary-600"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z"
          />
        </svg>
      ),
      title: "AI-Powered Coding",
      description:
        "Our AI analyzes clinical notes and suggests the most accurate ICD-10 and CPT codes, maximizing reimbursement while reducing audit risk.",
    },
    {
      icon: (
        <svg
          className="h-6 w-6 text-primary-600"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z"
          />
        </svg>
      ),
      title: "Claim Scrubbing & Submission",
      description:
        "Every claim is automatically checked for errors before submission. Clean claims go out the door faster, with direct electronic submission to all major payers.",
    },
    {
      icon: (
        <svg
          className="h-6 w-6 text-primary-600"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z"
          />
        </svg>
      ),
      title: "Denial Management",
      description:
        "When denials happen, our AI analyzes the reason, drafts appeal letters, and resubmits automatically — so you recover revenue faster.",
    },
    {
      icon: (
        <svg
          className="h-6 w-6 text-primary-600"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            d="M3.75 3v11.25A2.25 2.25 0 006 16.5h2.25M3.75 3h-1.5m1.5 0h16.5m0 0h1.5m-1.5 0v11.25A2.25 2.25 0 0118 16.5h-2.25m-7.5 0h7.5m-7.5 0l-1 3m8.5-3l1 3m0 0l.5 1.5m-.5-1.5h-9.5m0 0l-.5 1.5m.75-9l3-3 2.148 2.148A12.061 12.061 0 0116.5 7.605"
          />
        </svg>
      ),
      title: "Revenue Analytics",
      description:
        "Real-time dashboard showing claim status, denial rates, revenue recovery, and payment trends. Know exactly how your practice is performing.",
    },
    {
      icon: (
        <svg
          className="h-6 w-6 text-primary-600"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            d="M9 12.75L11.25 15 15 9.75m-3-3.75H3.375c-.621 0-1.125.504-1.125 1.125v12c0 .621.504 1.125 1.125 1.125h17.25c.621 0 1.125-.504 1.125-1.125V6.375c0-.621-.504-1.125-1.125-1.125H12M9 3.75h6"
          />
        </svg>
      ),
      title: "No Integration Needed",
      description:
        "Works with your existing EHR and practice management system. No complex setup, no IT projects, no disruption to your workflow.",
    },
    {
      icon: (
        <svg
          className="h-6 w-6 text-primary-600"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            d="M18 18.72a9.094 9.094 0 003.741-.479 3 3 0 00-4.682-2.72m.94 3.198l.001.031c0 .225-.012.447-.037.666A11.944 11.944 0 0112 21c-2.17 0-4.207-.576-5.963-1.584A6.062 6.062 0 016 18.719m12 0a5.971 5.971 0 00-.941-3.197m0 0A5.995 5.995 0 0012 12.75a5.995 5.995 0 00-5.058 2.772m0 0a3 3 0 00-4.681 2.72 8.986 8.986 0 003.74.477m.94-3.197a5.971 5.971 0 00-.94 3.197M15 6.75a3 3 0 11-6 0 3 3 0 016 0zm6 3a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0zm-13.5 0a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0z"
          />
        </svg>
      ),
      title: "Expert Support",
      description:
        "Our team of medical billing experts reviews complex cases alongside the AI. You get the best of both: machine speed and human judgment.",
    },
  ];

  return (
    <section id="features" className="bg-gray-50 py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-6">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
            Everything you need to get paid
          </h2>
          <p className="mt-4 text-lg text-gray-600">
            ClaimAI handles the entire revenue cycle so you can focus on patient
            care.
          </p>
        </div>

        <div className="mt-16 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature) => (
            <div
              key={feature.title}
              className="card-hover rounded-xl border border-gray-200 bg-white p-8"
            >
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-primary-50">
                {feature.icon}
              </div>
              <h3 className="mb-3 text-lg font-semibold text-gray-900">
                {feature.title}
              </h3>
              <p className="text-sm leading-relaxed text-gray-600">
                {feature.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── How It Works ──────────────────────────────────────────────────────

function HowItWorks() {
  const steps = [
    {
      num: "01",
      title: "Connect Your Practice",
      description:
        "Tell us about your practice and connect your existing EHR. Our onboarding team handles the setup — no IT expertise needed.",
    },
    {
      num: "02",
      title: "AI Learns Your Workflow",
      description:
        "Our AI analyzes your clinical notes, coding patterns, and payer mix to tailor suggestions to your specific practice.",
    },
    {
      num: "03",
      title: "Submit Clean Claims",
      description:
        "AI-reviewed claims are automatically submitted to payers. Errors are caught and fixed before they leave your practice.",
    },
    {
      num: "04",
      title: "Get Paid Faster",
      description:
        "Track payments in real-time. Denials are analyzed and appealed automatically. Revenue flows in — not paperwork.",
    },
  ];

  return (
    <section id="how-it-works" className="py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-6">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
            How It Works
          </h2>
          <p className="mt-4 text-lg text-gray-600">
            From setup to payment in four simple steps.
          </p>
        </div>

        <div className="mt-16 grid gap-8 md:grid-cols-4">
          {steps.map((step) => (
            <div key={step.num} className="relative text-center">
              {/* Step number */}
              <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl gradient-bg text-2xl font-bold text-white shadow-lg">
                {step.num}
              </div>

              {/* Connector line (desktop) */}
              <div className="absolute top-8 left-[calc(50%+3rem)] hidden h-0.5 w-[calc(100%-6rem)] bg-gradient-to-r from-primary-200 to-teal-200 md:block" />

              <h3 className="mb-3 text-lg font-semibold text-gray-900">
                {step.title}
              </h3>
              <p className="text-sm leading-relaxed text-gray-600">
                {step.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── Pricing ───────────────────────────────────────────────────────────

function Pricing() {
  const tiers = [
    {
      name: "Starter",
      price: "$399",
      period: "/mo",
      description: "For small practices ready to streamline billing",
      providers: "1–3 providers",
      features: [
        "AI-powered coding suggestions",
        "Automated claim scrubbing",
        "Direct claim submission",
        "Denial analysis & alerts",
        "Real-time dashboard",
        "Email support",
      ],
      cta: "Get Early Access",
      featured: false,
    },
    {
      name: "Growth",
      price: "$999",
      period: "/mo",
      description: "For growing practices maximizing revenue",
      providers: "4–10 providers",
      features: [
        "Everything in Starter",
        "Priority claim submission",
        "Automated denial appeals",
        "Revenue analytics",
        "Custom coding rules",
        "Priority support",
      ],
      cta: "Get Early Access",
      featured: true,
    },
    {
      name: "Scale",
      price: "$1,999",
      period: "/mo",
      description: "For large practices with complex needs",
      providers: "11–20 providers",
      features: [
        "Everything in Growth",
        "Full revenue cycle management",
        "Advanced denial prevention",
        "Multi-location support",
        "Dedicated account manager",
        "24/7 phone & chat support",
      ],
      cta: "Contact Sales",
      featured: false,
    },
  ];

  return (
    <section id="pricing" className="bg-gray-50 py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-6">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
            Simple, transparent pricing
          </h2>
          <p className="mt-4 text-lg text-gray-600">
            No hidden fees. No surprise charges. Pick the plan that fits your
            practice.
          </p>
        </div>

        <div className="mt-16 grid gap-8 lg:grid-cols-3">
          {tiers.map((tier) => (
            <div
              key={tier.name}
              className={`relative rounded-2xl border-2 p-8 ${
                tier.featured
                  ? "border-primary-500 bg-white shadow-xl"
                  : "border-gray-200 bg-white shadow-sm"
              }`}
            >
              {/* Featured badge */}
              {tier.featured && (
                <div className="absolute -top-4 left-1/2 -translate-x-1/2 rounded-full gradient-bg px-4 py-1 text-xs font-semibold text-white">
                  Most Popular
                </div>
              )}

              {/* Header */}
              <div className="mb-6">
                <h3 className="text-lg font-semibold text-gray-900">
                  {tier.name}
                </h3>
                <p className="mt-1 text-sm text-gray-500">
                  {tier.description}
                </p>
                <div className="mt-4 flex items-baseline gap-1">
                  <span className="text-4xl font-extrabold text-gray-900">
                    {tier.price}
                  </span>
                  <span className="text-sm text-gray-500">{tier.period}</span>
                </div>
                <p className="mt-1 text-sm font-medium text-primary-600">
                  {tier.providers}
                </p>
              </div>

              {/* Features */}
              <ul className="mb-8 space-y-3">
                {tier.features.map((feature) => (
                  <li
                    key={feature}
                    className="flex items-start gap-3 text-sm text-gray-600"
                  >
                    <span className="mt-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-teal-50 text-teal-600 text-xs">
                      ✓
                    </span>
                    {feature}
                  </li>
                ))}
              </ul>

              {/* CTA */}
              <a
                href="#cta"
                className={`block rounded-xl py-3 text-center text-sm font-semibold transition-all ${
                  tier.featured
                    ? "gradient-bg text-white shadow-md hover:shadow-lg hover:opacity-90"
                    : "border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 hover:shadow-md"
                }`}
              >
                {tier.cta}
              </a>
            </div>
          ))}
        </div>

        {/* Add-on notice */}
        <div className="mx-auto mt-10 max-w-2xl rounded-xl border border-gray-200 bg-white p-6 text-center">
          <p className="text-sm text-gray-600">
            <span className="font-semibold text-gray-900">
              Need full revenue cycle management?
            </span>{" "}
            Add our RCM service for just{" "}
            <span className="font-semibold text-primary-600">
              0.5% of collected revenue
            </span>
            . We handle everything from claim to payment.
          </p>
        </div>
      </div>
    </section>
  );
}

// ─── CTA Section ───────────────────────────────────────────────────────

function CTA() {
  return (
    <section id="cta" className="py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-6">
        <div className="relative overflow-hidden rounded-3xl gradient-bg px-8 py-16 text-center shadow-2xl sm:px-16">
          {/* Decorative circles */}
          <div className="absolute -top-20 -right-20 h-64 w-64 rounded-full bg-white/5" />
          <div className="absolute -bottom-20 -left-20 h-48 w-48 rounded-full bg-white/5" />

          <div className="relative">
            <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Ready to get paid faster?
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-lg text-primary-100">
              Join 200+ medical practices already on the waitlist. Be the first
              to experience the future of medical billing.
            </p>

            <div className="mx-auto mt-10 max-w-md">
              <form
                className="flex flex-col gap-4 sm:flex-row"
                onSubmit={(e) => e.preventDefault()}
              >
                <input
                  type="email"
                  placeholder="Enter your work email"
                  className="flex-1 rounded-xl border border-white/20 bg-white/10 px-5 py-3.5 text-white placeholder-primary-200 backdrop-blur-sm focus:outline-none focus:ring-2 focus:ring-white/40"
                  required
                />
                <button
                  type="submit"
                  className="rounded-xl bg-white px-8 py-3.5 font-semibold text-primary-700 shadow-lg transition-all hover:bg-primary-50 hover:shadow-xl"
                >
                  Get Early Access
                </button>
              </form>
              <p className="mt-4 text-sm text-primary-200">
                No credit card required. Free during early access.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

// ─── Footer ────────────────────────────────────────────────────────────

function Footer() {
  return (
    <footer className="border-t border-gray-100 bg-white py-12">
      <div className="mx-auto max-w-7xl px-6">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div className="sm:col-span-2 lg:col-span-2">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg gradient-bg text-white text-sm font-bold">
                C
              </div>
              <span className="text-xl font-bold text-gray-900">ClaimAI</span>
            </div>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-gray-500">
              AI-powered medical billing for independent practices. Reduce
              errors, eliminate denials, and get paid in under 10 days.
            </p>
          </div>

          {/* Product */}
          <div>
            <h4 className="mb-4 text-sm font-semibold text-gray-900">
              Product
            </h4>
            <ul className="space-y-3">
              {["Features", "Pricing", "How It Works", "FAQ"].map((item) => (
                <li key={item}>
                  <a
                    href={`#${item.toLowerCase().replace(/\s+/g, "-")}`}
                    className="text-sm text-gray-500 transition-colors hover:text-primary-600"
                  >
                    {item}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Company */}
          <div>
            <h4 className="mb-4 text-sm font-semibold text-gray-900">
              Company
            </h4>
            <ul className="space-y-3">
              {["About", "Blog", "Contact", "Privacy"].map((item) => (
                <li key={item}>
                  <a
                    href="#"
                    className="text-sm text-gray-500 transition-colors hover:text-primary-600"
                  >
                    {item}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-12 border-t border-gray-100 pt-8 text-center text-sm text-gray-400">
          &copy; {new Date().getFullYear()} ClaimAI. All rights reserved.
        </div>
      </div>
    </footer>
  );
}

// ─── Home Page ─────────────────────────────────────────────────────────

function Home() {
  const businessName = Route.useLoaderData();

  return (
    <div className="min-h-dvh">
      <Navbar />
      <main>
        <Hero />
        <ProblemSolution />
        <Features />
        <HowItWorks />
        <Pricing />
        <CTA />
      </main>
      <Footer />
    </div>
  );
}