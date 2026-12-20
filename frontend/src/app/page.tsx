
"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import Navbar from "../components/Navbar";

import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Blocks,
  Check,
  FileCheck2,
  Fingerprint,
  Landmark,
  LockKeyhole,
  Network,
  ShieldCheck,
  Sparkles,
  WalletCards,
  ChartNoAxesCombined,
  ScanSearch,
} from "lucide-react";

// --------------------------------------------------
// HOW IT WORKS
// --------------------------------------------------

const steps = [
  {
    n: "01",
    title: "Establish identity",
    text: "A borrower creates a verifiable digital identity and shares only the information needed for an application.",
    icon: Fingerprint,
  },
  {
    n: "02",
    title: "Understand the business",
    text: "Financial details and supporting documents create a clearer picture of cash flow and repayment capacity.",
    icon: ScanSearch,
  },
  {
    n: "03",
    title: "Assess with AI",
    text: "An explainable risk assessment highlights relevant indicators. It informs the decision; it does not make it.",
    icon: Sparkles,
  },
  {
    n: "04",
    title: "Decide with confidence",
    text: "The lender reviews the application and chooses full approval, progressive approval or rejection.",
    icon: Landmark,
  },
  {
    n: "05",
    title: "Release in stages",
    text: "Smart-contract workflows record disbursement and repayment milestones for the approved loan plan.",
    icon: Blocks,
  },
  {
    n: "06",
    title: "Verify the journey",
    text: "Auditable events and document references make the loan lifecycle easier to inspect.",
    icon: FileCheck2,
  },
];

// --------------------------------------------------
// PLATFORM PILLARS
// --------------------------------------------------

const pillars = [
  {
    no: "01",
    title: "Credit intelligence",
    text: "Bring cash-flow patterns, obligations and repayment signals into one explainable view.",
    icon: ChartNoAxesCombined,
  },
  {
    no: "02",
    title: "Progressive lending",
    text: "Release an initial amount, then consider further disbursement as agreed milestones are met.",
    icon: WalletCards,
  },
  {
    no: "03",
    title: "Verifiable records",
    text: "Keep important loan events tamper-evident and available for independent review.",
    icon: Network,
  },
  {
    no: "04",
    title: "Digital identity",
    text: "Connect applications to verifiable identity credentials and securely managed documents.",
    icon: Fingerprint,
  },
];

// --------------------------------------------------
// TECHNOLOGY
// --------------------------------------------------

const technology = [
  {
    icon: Sparkles,
    title: "AI & machine learning",
    desc: "Surface explainable financial risk signals.",
  },
  {
    icon: Blocks,
    title: "Blockchain & smart contracts",
    desc: "Record loan lifecycle events and enforce approved workflows.",
  },
  {
    icon: Fingerprint,
    title: "Digital identity",
    desc: "Support verifiable identity credentials.",
  },
  {
    icon: Network,
    title: "IPFS document storage",
    desc: "Reference supporting documents through content identifiers.",
  },
];

// --------------------------------------------------
// LENDING CHALLENGES
// --------------------------------------------------

const challenges = [
  {
    n: "01",
    title: "Thin financial files",
    description:
      "Reliable business activity is not always reflected in formal credit history.",
  },
  {
    n: "02",
    title: "Incomplete context",
    description:
      "Lenders may lack a clear view of cash flow, obligations and business stability.",
  },
  {
    n: "03",
    title: "All-or-nothing outcomes",
    description:
      "A high requested amount can lead to rejection when a staged approach may be worth assessing.",
  },
];

// --------------------------------------------------
// PROGRESSIVE LENDING DEMO
// --------------------------------------------------

const stages = [
  {
    label: "Application received",
    detail: "₹1,00,000 requested by the business",
    paid: "₹0",
    released: "₹0",
    status: "Under review",
    nextAction: "Review application",
  },
  {
    label: "Initial tranche released",
    detail: "Lender authorises the first ₹50,000",
    paid: "₹0",
    released: "₹50,000",
    status: "First tranche disbursed",
    nextAction: "Begin repayment",
  },
  {
    label: "Repayment milestones",
    detail: "The borrower completes the agreed instalments",
    paid: "2 of 2",
    released: "₹50,000",
    status: "Milestones achieved",
    nextAction: "Lender reviews",
  },
  {
    label: "Lender authorisation",
    detail: "Lender reviews eligibility and authorises the next tranche",
    paid: "2 of 2",
    released: "₹50,000",
    status: "Second tranche authorised",
    nextAction: "Disbursement pending",
  },
];

// --------------------------------------------------
// MAIN PAGE
// --------------------------------------------------

export default function HomePage() {
  const [stage, setStage] = useState(0);

  const current = stages[stage];

  return (
    <main className="min-h-screen bg-[#FCF9F4] text-[#0B162C] selection:bg-[#E8D5A7] selection:text-[#0B162C]">

      {/* NAVBAR */}

      <Navbar />

      <section
        id="top"
        className="relative overflow-hidden border-b border-[#E5DED2]"
      >
        <div className="wrap grid min-h-[650px] items-center gap-12 py-16 lg:grid-cols-[.92fr_1.08fr] lg:py-20">

          {/* Hero content */}

          <div className="reveal relative z-10">

            <div className="mb-7 flex items-center gap-3">
              <span className="h-px w-9 bg-[#C59B43]" />

              <span className="eyebrow">
                A more considered way to lend
              </span>
            </div>

            <h1 className="max-w-[650px] text-[42px] font-semibold leading-[1.12] tracking-[-2.1px] sm:text-[54px] lg:text-[60px]">
              Credit should see{" "}
              <span className="text-[#9A742F]">potential,</span> not just
              history.
            </h1>

            <p className="mt-7 max-w-[500px] text-[17px] leading-[1.8] text-[#596477]">
              UdyamFlow helps lenders understand underserved businesses
              through explainable credit intelligence and milestone-based
              lending.
            </p>

            <div className="mt-9 flex flex-wrap gap-3">
              <a href="#how-it-works" className="btn-primary rounded-md">
                Explore how it works
                <ArrowRight size={16} />
              </a>

              <a href="#progressive" className="btn-secondary rounded-md">
                Discover progressive lending
                <ArrowDownRight size={16} />
              </a>
            </div>

            <div className="mt-12 flex flex-wrap items-center gap-x-7 gap-y-3 border-t border-[#E5DED2] pt-6 text-[11px] font-semibold uppercase tracking-[.12em] text-[#687386]">

              <span className="flex items-center gap-2">
                <ShieldCheck size={15} className="text-[#9A742F]" />
                Explainable assessment
              </span>

              <span className="flex items-center gap-2">
                <Blocks size={15} className="text-[#9A742F]" />
                Verifiable records
              </span>

              <span className="flex items-center gap-2">
                <Fingerprint size={15} className="text-[#9A742F]" />
                Digital identity
              </span>

            </div>
          </div>

          {/* Hero image */}

          <div className="relative reveal [animation-delay:120ms]">

            <div className="photo-frame h-[440px] sm:h-[520px] lg:h-[560px]">
              <Image
                src="/images/image_1.png"
                alt="Indian textile business owner in his workshop"
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 55vw"
                className="object-cover object-center"
              />

              <div className="absolute inset-0 bg-gradient-to-t from-[#0B162C]/55 via-transparent to-transparent" />

              <div className="absolute bottom-7 left-7 text-white">
                <p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#E8D5A7]">
                  Built around real businesses
                </p>

                <p className="mt-2 font-display text-xl font-medium">
                  Every enterprise has a story.
                </p>
              </div>
            </div>

            {/* Floating loan card */}

            <div className="absolute -bottom-7 -left-7 hidden w-[270px] border border-[#E5DED2] bg-white p-5 shadow-[0_18px_50px_-28px_rgba(11,22,44,.4)] sm:block">

              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-[.14em] text-[#788194]">
                  Illustrative loan journey
                </span>

                <BadgeCheck size={17} className="text-[#1B6B4A]" />
              </div>

              <p className="mt-3 font-display text-[26px] font-semibold tracking-[-1px]">
                ₹1,00,000
              </p>

              <div className="mt-3 flex h-2 overflow-hidden bg-[#EAE5DC]">
                <span className="w-1/2 bg-[#0B162C]" />
                <span className="w-1/2 bg-[#C59B43]" />
              </div>

              <div className="mt-2 flex justify-between text-[10px] text-[#687386]">
                <span>₹50,000 initial</span>
                <span>₹50,000 conditional</span>
              </div>
            </div>

            {/* Trust badge */}

            <div className="absolute -right-4 top-9 hidden border border-white/30 bg-[#0B162C] px-4 py-3 text-white shadow-lg md:block">

              <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-[#E8D5A7]">
                <LockKeyhole size={13} />
                Trust by design
              </div>

              <p className="mt-1 text-[12px] text-white/80">
                Identity · Assessment · Audit
              </p>
            </div>

          </div>
        </div>
      </section>

      {/* ------------------------------------------------
          THE CHALLENGE
      ------------------------------------------------ */}

      <section id="why" className="section-pad">
        <div className="wrap">

          <div className="grid gap-12 lg:grid-cols-[.8fr_1.2fr]">

            <div>
              <p className="eyebrow">
                The gap in today&apos;s lending journey
              </p>

              <h2 className="mt-5 max-w-[430px] text-[34px] font-semibold leading-[1.2] tracking-[-1.3px] sm:text-[42px]">
                Good businesses shouldn&apos;t be invisible to credit.
              </h2>

              <div className="gold-rule mt-7" />

              <p className="mt-6 max-w-[390px] text-[15px] leading-7 text-[#697386]">
                A business can be active, dependable and growing—yet still
                struggle to show its creditworthiness through conventional
                records alone.
              </p>
            </div>

            <div className="grid gap-0 border-y border-[#E5DED2] sm:grid-cols-3">

              {challenges.map((item, i) => (
                <div
                  key={item.n}
                  className={`py-7 sm:px-6 ${
                    i !== 0 ? "sm:border-l sm:border-[#E5DED2]" : ""
                  }`}
                >
                  <span className="number text-[12px] font-semibold text-[#A27C36]">
                    {item.n}
                  </span>

                  <h3 className="mt-5 font-display text-[17px] font-semibold">
                    {item.title}
                  </h3>

                  <p className="mt-3 text-[13px] leading-6 text-[#697386]">
                    {item.description}
                  </p>
                </div>
              ))}

            </div>
          </div>

          {/* Supporting image and content */}

          <div className="mt-16 grid items-stretch gap-5 md:grid-cols-[1.1fr_.9fr]">

            <div className="photo-frame min-h-[300px]">
              <Image
                src="/images/image_2.png"
                alt="Small business owner reviewing business records"
                fill
                sizes="(max-width: 768px) 100vw, 50vw"
                className="object-cover"
              />
            </div>

            <div className="flex flex-col justify-center bg-[#F2EDE4] p-8 sm:p-11">

              <p className="eyebrow">
                A better starting point
              </p>

              <h3 className="mt-4 font-display text-[25px] font-semibold leading-[1.3] tracking-[-.8px]">
                Look beyond a single score. Understand the business behind it.
              </h3>

              <p className="mt-5 text-[14px] leading-7 text-[#697386]">
                UdyamFlow brings identity, financial context and explainable
                risk signals into a review journey that keeps the lender in
                control.
              </p>

            </div>
          </div>

        </div>
      </section>

      {/* ------------------------------------------------
          PLATFORM APPROACH
      ------------------------------------------------ */}

      <section
        id="platform"
        className="section-pad border-y border-[#E5DED2] bg-white"
      >
        <div className="wrap">

          <div className="flex flex-col justify-between gap-7 md:flex-row md:items-end">

            <div className="max-w-[610px]">
              <p className="eyebrow">
                The UdyamFlow approach
              </p>

              <h2 className="mt-5 text-[34px] font-semibold leading-[1.2] tracking-[-1.3px] sm:text-[42px]">
                A smarter way to build financial trust.
              </h2>
            </div>

            <p className="max-w-[350px] text-[14px] leading-7 text-[#697386]">
              Four connected capabilities help make lending more informed,
              staged and verifiable.
            </p>

          </div>

          <div className="mt-14 grid gap-0 border-y border-[#E5DED2] md:grid-cols-2">

            {pillars.map((pillar, i) => {
              const Icon = pillar.icon;

              return (
                <article
                  key={pillar.no}
                  className={`group flex gap-6 py-8 ${
                    i % 2 === 1 ? "md:pl-10" : ""
                  } ${
                    i > 1 ? "border-t border-[#E5DED2]" : ""
                  } ${
                    i % 2 === 1
                      ? "md:border-l md:border-[#E5DED2]"
                      : ""
                  }`}
                >

                  <div className="flex h-12 w-12 shrink-0 items-center justify-center border border-[#D8C9A8] text-[#9A742F] transition-colors group-hover:bg-[#0B162C] group-hover:text-[#E8D5A7]">
                    <Icon size={21} />
                  </div>

                  <div>

                    <div className="flex items-center gap-3">
                      <span className="number text-[10px] font-bold tracking-widest text-[#A27C36]">
                        {pillar.no}
                      </span>

                      <h3 className="font-display text-[18px] font-semibold">
                        {pillar.title}
                      </h3>
                    </div>

                    <p className="mt-3 max-w-[420px] text-[13px] leading-6 text-[#697386]">
                      {pillar.text}
                    </p>

                  </div>
                </article>
              );
            })}

          </div>
        </div>
      </section>

      {/* ------------------------------------------------
          PROGRESSIVE LENDING
      ------------------------------------------------ */}

      <section
        id="progressive"
        className="section-pad bg-[#0B162C] text-white"
      >
        <div className="wrap">

          <div className="grid gap-12 lg:grid-cols-[.78fr_1.22fr] lg:items-end">

            {/* Explanation */}

            <div>

              <p className="eyebrow !text-[#D8B96F]">
                The signature difference
              </p>

              <h2 className="mt-5 text-[35px] font-semibold leading-[1.18] tracking-[-1.4px] sm:text-[44px]">
                Start with trust. Grow with every repayment.
              </h2>

              <p className="mt-6 max-w-[420px] text-[15px] leading-7 text-[#B8C1D0]">
                Progressive lending lets a lender structure a loan in
                stages—releasing an initial amount and considering the next
                tranche after agreed milestones.
              </p>

              <div className="mt-8 flex items-start gap-3 border-l-2 border-[#C59B43] pl-4">

                <ShieldCheck
                  size={18}
                  className="mt-1 shrink-0 text-[#D8B96F]"
                />

                <p className="text-[12px] leading-6 text-[#D5DCE6]">
                  AI provides a risk indication. The lender makes every
                  lending and subsequent disbursement decision.
                </p>

              </div>
            </div>

            {/* Interactive demo */}

            <div className="border border-[#33415A] bg-[#101F39] p-6 sm:p-8">

              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#33415A] pb-6">

                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[.16em] text-[#AEB9CA]">
                    Interactive example · Demo data
                  </p>

                  <p className="mt-2 font-display text-[32px] font-semibold tracking-[-1px]">
                    ₹1,00,000
                  </p>

                  <p className="mt-1 text-[12px] text-[#AEB9CA]">
                    Total requested loan
                  </p>
                </div>

                <div className="border border-[#536078] px-3 py-2 text-[11px] text-[#E8D5A7]">
                  Illustrative scenario
                </div>

              </div>

              {/* Loan structure */}

              <div className="mt-6">

                <div className="mb-2 flex justify-between text-[11px] font-semibold text-[#C9D1DD]">
                  <span>Disbursement structure</span>
                  <span>50% + 50%</span>
                </div>

                <div className="flex h-3 overflow-hidden bg-[#33415A]">
                  <div className="w-1/2 bg-[#E8D5A7]" />
                  <div className="w-1/2 bg-[#63728B]" />
                </div>

                <div className="mt-3 flex flex-wrap justify-between gap-2 text-[11px]">
                  <span className="text-[#E8D5A7]">
                    ₹50,000 · Initial tranche
                  </span>

                  <span className="text-[#AEB9CA]">
                    ₹50,000 · Conditional tranche
                  </span>
                </div>

              </div>

              {/* Interactive stages */}

              <div className="mt-8 grid gap-3 sm:grid-cols-[1fr_1fr]">

                {/* Stage selection */}

                <div className="space-y-2">

                  {stages.map((s, i) => (
                    <button
                      key={s.label}
                      type="button"
                      onClick={() => setStage(i)}
                      className={`demo-step flex w-full gap-3 px-4 py-3 text-left transition-colors ${
                        stage === i
                          ? "active bg-[#1A2B48]"
                          : i < stage
                            ? "done"
                            : "hover:bg-[#152642]"
                      }`}
                      aria-pressed={stage === i}
                    >

                      <span
                        className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center text-[10px] font-bold ${
                          i < stage
                            ? "bg-[#1B6B4A] text-white"
                            : stage === i
                              ? "bg-[#C59B43] text-[#0B162C]"
                              : "bg-[#33415A] text-[#D6DCE5]"
                        }`}
                      >
                        {i < stage ? <Check size={13} /> : i + 1}
                      </span>

                      <span>
                        <span className="block text-[12px] font-semibold">
                          {s.label}
                        </span>

                        <span className="mt-1 block text-[10px] leading-4 text-[#AEB9CA]">
                          {s.detail}
                        </span>
                      </span>

                    </button>
                  ))}

                </div>

                {/* Current stage details */}

                <div className="flex flex-col justify-between border border-[#3A4962] bg-[#0B162C] p-5">

                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[.14em] text-[#AEB9CA]">
                      Current stage
                    </p>

                    <p className="mt-3 font-display text-[18px] font-semibold">
                      {current.status}
                    </p>

                    <p className="mt-2 text-[12px] leading-5 text-[#AEB9CA]">
                      {current.detail}
                    </p>
                  </div>

                  <div className="mt-8 space-y-4">

                    <div className="flex justify-between border-b border-[#33415A] pb-3">
                      <span className="text-[11px] text-[#AEB9CA]">
                        Disbursed
                      </span>

                      <strong className="number text-[13px]">
                        {current.released}
                      </strong>
                    </div>

                    <div className="flex justify-between border-b border-[#33415A] pb-3">
                      <span className="text-[11px] text-[#AEB9CA]">
                        Repayment progress
                      </span>

                      <strong className="number text-[13px]">
                        {current.paid}
                      </strong>
                    </div>

                    <div className="flex justify-between gap-2">
                      <span className="text-[11px] text-[#AEB9CA]">
                        Next action
                      </span>

                      <strong className="text-right text-[11px] text-[#E8D5A7]">
                        {current.nextAction}
                      </strong>
                    </div>

                  </div>
                </div>

              </div>

              {/* Demo controls */}

              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#33415A] pt-5">

                <p className="text-[10px] text-[#9EABBE]">
                  Select a stage to explore the loan journey.
                </p>

                <div className="flex gap-2">

                  <button
                    type="button"
                    onClick={() =>
                      setStage((previous) => Math.max(0, previous - 1))
                    }
                    disabled={stage === 0}
                    className="border border-[#536078] px-4 py-2 text-[11px] font-semibold text-white disabled:opacity-30"
                  >
                    Previous
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setStage((previous) =>
                        Math.min(stages.length - 1, previous + 1)
                      )
                    }
                    disabled={stage === stages.length - 1}
                    className="bg-[#C59B43] px-4 py-2 text-[11px] font-bold text-[#0B162C] disabled:opacity-40"
                  >
                    Next stage
                    <ArrowRight size={13} className="ml-1 inline" />
                  </button>

                </div>
              </div>

              <p className="mt-4 text-[10px] leading-5 text-[#8F9CB0]">
                Demonstration only. Actual tranche eligibility, repayment
                status and disbursement authorisation must be confirmed by
                the backend and lender.
              </p>

            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------
          HOW IT WORKS
      ------------------------------------------------ */}

      <section id="how-it-works" className="section-pad">
        <div className="wrap">

          <div className="max-w-[650px]">

            <p className="eyebrow">
              From application to verification
            </p>

            <h2 className="mt-5 text-[34px] font-semibold leading-[1.2] tracking-[-1.3px] sm:text-[42px]">
              A clear journey. A more accountable decision.
            </h2>

            <p className="mt-5 text-[14px] leading-7 text-[#697386]">
              Each step has a defined role, from borrower identity to
              lender approval and independent audit.
            </p>

          </div>

          <div className="mt-14 grid gap-x-10 gap-y-0 md:grid-cols-2 lg:grid-cols-3">

            {steps.map((s) => {
              const Icon = s.icon;

              return (
                <article
                  key={s.n}
                  className="relative border-t border-[#D9D0C2] py-7"
                >

                  <div className="flex items-center justify-between">

                    <span className="number text-[11px] font-bold tracking-widest text-[#A27C36]">
                      {s.n}
                    </span>

                    <Icon
                      size={20}
                      strokeWidth={1.5}
                      className="text-[#9A742F]"
                    />

                  </div>

                  <h3 className="mt-7 font-display text-[17px] font-semibold">
                    {s.title}
                  </h3>

                  <p className="mt-3 max-w-[330px] text-[13px] leading-6 text-[#697386]">
                    {s.text}
                  </p>

                </article>
              );
            })}

          </div>
        </div>
      </section>

      {/* ------------------------------------------------
          TECHNOLOGY
      ------------------------------------------------ */}

      <section className="border-y border-[#E5DED2] bg-[#F2EDE4] py-16">
        <div className="wrap grid gap-10 lg:grid-cols-[.8fr_1.2fr] lg:items-center">

          <div>

            <p className="eyebrow">
              The technology behind the trust
            </p>

            <h2 className="mt-4 font-display text-[30px] font-semibold leading-tight tracking-[-1px]">
              Purposeful technology. Human decisions.
            </h2>

          </div>

          <div className="grid gap-x-8 gap-y-6 sm:grid-cols-2">

            {technology.map(({ icon: Icon, title, desc }) => (
              <div key={title} className="flex gap-4">

                <Icon
                  size={20}
                  className="mt-1 shrink-0 text-[#9A742F]"
                />

                <div>

                  <h3 className="text-[13px] font-bold">
                    {title}
                  </h3>

                  <p className="mt-1 text-[12px] leading-5 text-[#697386]">
                    {desc}
                  </p>

                </div>

              </div>
            ))}

          </div>
        </div>
      </section>

      {/* ------------------------------------------------
          FINAL CTA
      ------------------------------------------------ */}

      <section className="relative overflow-hidden bg-[#0B162C] py-20 text-white sm:py-24">

        <div className="wrap relative z-10 flex flex-col items-start justify-between gap-9 md:flex-row md:items-end">

          <div className="max-w-[680px]">

            <p className="eyebrow !text-[#D8B96F]">
              UdyamFlow
            </p>

            <h2 className="mt-5 font-display text-[36px] font-semibold leading-[1.18] tracking-[-1.4px] sm:text-[48px]">
              Let financial trust grow with every step.
            </h2>

            <p className="mt-5 max-w-[560px] text-[15px] leading-7 text-[#B8C1D0]">
              A lending journey where businesses can demonstrate potential,
              lenders can make informed decisions and every milestone can
              be reviewed.
            </p>

          </div>

          <div className="flex flex-wrap gap-3">

            <Link
              href="/register"
              className="rounded-sm inline-flex items-center gap-2 bg-[#C59B43] px-6 py-4 text-[12px] font-bold text-[#0B162C] transition hover:bg-[#E8D5A7]"
            >
              Explore UdyamFlow
              <ArrowUpRight size={16} />
            </Link>

            <a
              href="#progressive"
              className="rounded-sm inline-flex items-center gap-2 border border-[#65718A] px-6 py-4 text-[12px] font-bold text-white transition hover:border-[#E8D5A7]"
            >
              See progressive lending
              <ArrowDownRight size={16} />
            </a>

          </div>

        </div>
      </section>

      {/* ------------------------------------------------
          FOOTER
      ------------------------------------------------ */}

      <footer className="bg-[#080F1E] py-10 text-white">
        <div className="wrap">

          <div className="flex flex-col justify-between gap-8 border-b border-white/15 pb-8 sm:flex-row sm:items-center">

            {/* Footer brand */}

            <div className="flex items-center gap-3">

              <span className="rounded-sm grid h-9 w-9 place-items-center border border-[#C59B43] text-[#E8D5A7]">
                <Landmark size={18} />
              </span>

              <div>
                <p className="font-display text-[16px] font-semibold">
                  UdyamFlow
                </p>

                <p className="mt-1 text-[10px] text-[#AEB9CA]">
                  Building financial trust. Unlocking business growth.
                </p>
              </div>

            </div>

            {/* Footer navigation */}

            <div className="flex flex-wrap gap-x-6 gap-y-3 text-[11px] text-[#B8C1D0]">

              <a href="#why" className="hover:text-[#E8D5A7]">
                The challenge
              </a>

              <a href="#platform" className="hover:text-[#E8D5A7]">
                Our approach
              </a>

              <a href="#progressive" className="hover:text-[#E8D5A7]">
                Progressive lending
              </a>

              <a href="#how-it-works" className="hover:text-[#E8D5A7]">
                How it works
              </a>

            </div>
          </div>

          {/* Copyright */}

          <div className="flex flex-col justify-between gap-3 pt-6 text-[10px] text-[#7F8BA0] sm:flex-row">

            <span>
              © 2026 UdyamFlow. Product demonstration.
            </span>

            <span>
              Illustrative scenarios only · No live lending or financial
              decisions
            </span>

          </div>

        </div>
      </footer>

    </main>
  );
}
