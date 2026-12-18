
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import Navbar from "../../components/Navbar";

import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Fingerprint,
  Landmark,
  ShieldCheck,
  ChartNoAxesCombined,
  WalletCards,
  Network,
  FileCheck2,
} from "lucide-react";

export const metadata: Metadata = {
  title: "About Us | UdyamFlow",
  description:
    "Learn about UdyamFlow and our approach to more informed, transparent and accountable business lending.",
};

const principles = [
  {
    number: "01",
    title: "Understand the business",
    description:
      "A lending assessment should consider relevant financial context, business activity and supporting information rather than relying on a single indicator.",
  },
  {
    number: "02",
    title: "Keep decisions accountable",
    description:
      "AI can help surface financial risk indicators, but lending decisions should remain with the authorised lender.",
  },
  {
    number: "03",
    title: "Make progress visible",
    description:
      "Loan applications, decisions, repayments and disbursement events should have a clear and reviewable history.",
  },
];

const capabilities = [
  {
    number: "01",
    title: "Digital identity",
    description:
      "Connect borrowers with verifiable identity credentials and a more structured application process.",
    icon: Fingerprint,
  },
  {
    number: "02",
    title: "Explainable credit intelligence",
    description:
      "Bring relevant financial information and risk indicators together to support lender review.",
    icon: ChartNoAxesCombined,
  },
  {
    number: "03",
    title: "Progressive lending",
    description:
      "Support lending plans where funds may be released in stages, subject to agreed conditions and lender authorisation.",
    icon: WalletCards,
  },
  {
    number: "04",
    title: "Verifiable records",
    description:
      "Maintain traceable loan events and document references for inspection and audit.",
    icon: Network,
  },
];

const participants = [
  {
    title: "Borrowers",
    description:
      "Submit applications, provide business information and follow their loan journey.",
    icon: Landmark,
  },
  {
    title: "Lenders",
    description:
      "Review applications, assess risk information and make lending decisions.",
    icon: WalletCards,
  },
  {
    title: "Auditors",
    description:
      "Inspect relevant loan events, records and document references.",
    icon: FileCheck2,
  },
];

export default function AboutPage() {
  return (
    <main className="min-h-screen overflow-hidden bg-[#FCF9F4] text-[#0B162C]">
      <Navbar />

      {/* HERO */}

      <section
        id="top"
        className="border-b border-[#E5DED2]"
      >
        <div className="wrap grid items-center gap-12 py-16 lg:grid-cols-[.9fr_1.1fr] lg:py-24">

          <div>
            <div className="flex items-center gap-3">
              <span className="h-px w-9 bg-[#C59B43]" />
              <p className="eyebrow">About UdyamFlow</p>
            </div>

            <h1 className="mt-7 max-w-[590px] font-display text-[39px] font-semibold leading-[1.14] tracking-[-1.8px] sm:text-[51px] lg:text-[57px]">
              A better way to understand the businesses behind credit.
            </h1>

            <p className="mt-7 max-w-[490px] text-[15px] leading-8 text-[#697386]">
              UdyamFlow is being built around a simple idea: business
              lending should consider more than financial history alone.
              It should bring relevant information, human decisions
              and transparent records into one connected journey.
            </p>

            <div className="mt-9 flex flex-wrap gap-3">
              <a href="#our-approach" className="btn-primary">
                Our approach
                <ArrowDownRight size={16} />
              </a>

              <Link href="/register" className="btn-secondary">
                Join UdyamFlow
                <ArrowUpRight size={15} />
              </Link>
            </div>
          </div>

          <div className="relative">
            <div className="photo-frame relative h-[390px] sm:h-[490px] lg:h-[530px]">
              <Image
                src="/images/image_1.png"
                alt="Small textile business owner working in his workshop"
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 55vw"
                className="object-cover object-center"
              />

              <div className="absolute inset-0 bg-gradient-to-t from-[#0B162C]/45 via-transparent to-transparent" />

              <div className="absolute bottom-7 left-7 max-w-[300px] text-white">
                <p className="text-[10px] font-bold uppercase tracking-[.18em] text-[#E8D5A7]">
                  The people behind the business
                </p>
                <p className="mt-2 font-display text-xl font-medium">
                  Every business has its own story.
                </p>
              </div>
            </div>

            <div className="absolute -bottom-6 -left-4 hidden border border-[#E5DED2] bg-white p-5 shadow-[0_15px_40px_-28px_rgba(11,22,44,.4)] sm:block lg:-left-7">
              <p className="text-[10px] font-bold uppercase tracking-[.15em] text-[#9A742F]">
                Our guiding thought
              </p>
              <p className="mt-2 max-w-[210px] font-display text-[15px] font-semibold leading-6">
                Credit should see potential, not just history.
              </p>
            </div>
          </div>

        </div>
      </section>

      {/* WHY WE ARE BUILDING IT */}

      <section className="section-pad">
        <div className="wrap grid gap-12 lg:grid-cols-[.8fr_1.2fr]">

          <div>
            <p className="eyebrow">Why we are building UdyamFlow</p>

            <h2 className="mt-5 max-w-[430px] font-display text-[33px] font-semibold leading-[1.2] tracking-[-1.2px] sm:text-[40px]">
              A business is more than the documents it can produce.
            </h2>

            <div className="gold-rule mt-7" />

            <p className="mt-6 max-w-[390px] text-[14px] leading-7 text-[#697386]">
              Many small businesses build their operations through
              consistent work, customer relationships and day-to-day
              financial activity. However, that picture may not always
              be visible through conventional lending information.
            </p>
          </div>

          <div className="flex flex-col justify-center">
            <p className="text-[16px] leading-8 text-[#394559]">
              We are exploring how digital identity, financial data,
              explainable AI and verifiable records can make it easier
              for lenders to understand an applicant&apos;s circumstances.
            </p>

            <p className="mt-6 text-[14px] leading-7 text-[#697386]">
              The goal is not to replace lender judgement or promise
              that every application will be approved. It is to create
              a more structured way to review information and manage
              a loan throughout its lifecycle.
            </p>

            <div className="mt-9 border-l-2 border-[#C59B43] pl-5">
              <p className="font-display text-[17px] font-semibold leading-7">
                Better information can support better-informed decisions.
              </p>
            </div>
          </div>

        </div>
      </section>

      {/* IMAGE AND CONTEXT */}

      <section className="border-y border-[#E5DED2] bg-white py-16 sm:py-20">
        <div className="wrap grid items-center gap-10 lg:grid-cols-[1.05fr_.95fr]">

          <div className="photo-frame relative h-[320px] sm:h-[420px]">
            <Image
              src="/images/image_2.png"
              alt="Small business owner reviewing business information"
              fill
              sizes="(max-width: 1024px) 100vw, 55vw"
              className="object-cover"
            />
          </div>

          <div className="lg:pl-8">
            <p className="eyebrow">The idea behind the platform</p>

            <h2 className="mt-5 font-display text-[31px] font-semibold leading-[1.2] tracking-[-1px] sm:text-[38px]">
              Bring the lending journey into one clearer view.
            </h2>

            <p className="mt-6 text-[14px] leading-7 text-[#697386]">
              Applications, identity information, financial assessments,
              lender decisions and repayment events are often handled
              across different steps and records.
            </p>

            <p className="mt-4 text-[14px] leading-7 text-[#697386]">
              UdyamFlow aims to connect these stages so participants
              can understand where an application stands and what
              has happened throughout the loan journey.
            </p>

            <a
              href="#our-approach"
              className="mt-7 inline-flex items-center gap-2 text-[12px] font-bold text-[#9A742F] transition hover:text-[#0B162C]"
            >
              Explore our approach
              <ArrowRight size={15} />
            </a>
          </div>

        </div>
      </section>

      {/* OUR APPROACH */}

      <section
        id="our-approach"
        className="section-pad"
      >
        <div className="wrap">

          <div className="max-w-[650px]">
            <p className="eyebrow">What guides our approach</p>

            <h2 className="mt-5 font-display text-[34px] font-semibold leading-[1.2] tracking-[-1.3px] sm:text-[42px]">
              Technology should support decisions, not obscure them.
            </h2>

            <p className="mt-5 text-[14px] leading-7 text-[#697386]">
              We are approaching the lending process through a few
              practical principles.
            </p>
          </div>

          <div className="mt-14 grid gap-0 border-y border-[#E5DED2] md:grid-cols-3">

            {principles.map((item, index) => (
              <article
                key={item.number}
                className={`py-8 md:px-7 ${
                  index > 0
                    ? "border-t border-[#E5DED2] md:border-l md:border-t-0"
                    : ""
                }`}
              >
                <span className="number text-[12px] font-bold tracking-widest text-[#A27C36]">
                  {item.number}
                </span>

                <h3 className="mt-6 font-display text-[18px] font-semibold">
                  {item.title}
                </h3>

                <p className="mt-4 text-[13px] leading-7 text-[#697386]">
                  {item.description}
                </p>
              </article>
            ))}

          </div>

        </div>
      </section>

      {/* CAPABILITIES */}

      <section className="border-y border-[#E5DED2] bg-[#F2EDE4] py-16 sm:py-20">
        <div className="wrap grid gap-12 lg:grid-cols-[.75fr_1.25fr]">

          <div>
            <p className="eyebrow">The platform</p>

            <h2 className="mt-5 font-display text-[33px] font-semibold leading-[1.2] tracking-[-1.2px] sm:text-[40px]">
              Four connected capabilities.
            </h2>

            <p className="mt-6 max-w-[370px] text-[14px] leading-7 text-[#697386]">
              Each capability addresses a different part of the
              lending journey. Together, they provide a framework
              for more informed review and clearer records.
            </p>

            <div className="photo-frame relative mt-9 h-[230px]">
              <Image
                src="/images/image_3.png"
                alt="Small business environment"
                fill
                sizes="(max-width: 1024px) 100vw, 40vw"
                className="object-cover"
              />
            </div>
          </div>

          <div className="divide-y divide-[#DCD3C5] border-y border-[#DCD3C5]">

            {capabilities.map((item) => {
              const Icon = item.icon;

              return (
                <article
                  key={item.number}
                  className="flex gap-5 py-7 sm:gap-7"
                >
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center border border-[#D1C19F] text-[#9A742F]">
                    <Icon size={21} strokeWidth={1.5} />
                  </div>

                  <div>
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="number text-[10px] font-bold tracking-widest text-[#A27C36]">
                        {item.number}
                      </span>

                      <h3 className="font-display text-[17px] font-semibold">
                        {item.title}
                      </h3>
                    </div>

                    <p className="mt-3 max-w-[440px] text-[13px] leading-6 text-[#697386]">
                      {item.description}
                    </p>
                  </div>
                </article>
              );
            })}

          </div>

        </div>
      </section>

      {/* PROGRESSIVE LENDING */}

      <section className="section-pad bg-[#0B162C] text-white">
        <div className="wrap grid items-center gap-12 lg:grid-cols-[1fr_1fr]">

          <div>
            <p className="eyebrow !text-[#D8B96F]">
              A different lending structure
            </p>

            <h2 className="mt-5 font-display text-[34px] font-semibold leading-[1.2] tracking-[-1.2px] sm:text-[42px]">
              Consider lending in stages.
            </h2>

            <p className="mt-6 max-w-[450px] text-[14px] leading-7 text-[#B8C1D0]">
              Rather than treating every request as an all-or-nothing
              decision, progressive lending allows a lender to structure
              approved financing around initial and conditional tranches.
            </p>

            <p className="mt-5 max-w-[450px] text-[13px] leading-7 text-[#AEB9CA]">
              Further disbursement remains subject to agreed conditions,
              eligibility review and lender authorisation. Completing
              a milestone does not automatically release funds.
            </p>

            <Link
              href="/"
              className="mt-8 inline-flex items-center gap-2 text-[12px] font-bold text-[#E8D5A7] transition hover:text-white"
            >
              Explore the lending journey
              <ArrowRight size={15} />
            </Link>
          </div>

          {/* Illustrative tranche visual */}

          <div className="border border-[#33415A] bg-[#101F39] p-6 sm:p-8">

            <div className="flex items-center justify-between gap-3">
              <p className="text-[10px] font-bold uppercase tracking-[.16em] text-[#AEB9CA]">
                Illustrative example
              </p>

              <span className="border border-[#536078] px-3 py-2 text-[10px] text-[#E8D5A7]">
                Demo only
              </span>
            </div>

            <p className="mt-7 font-display text-[34px] font-semibold tracking-[-1px]">
              ₹1,00,000
            </p>

            <p className="mt-1 text-[12px] text-[#AEB9CA]">
              Requested financing
            </p>

            <div className="mt-7 flex h-3 overflow-hidden bg-[#33415A]">
              <div className="w-1/2 bg-[#E8D5A7]" />
              <div className="w-1/2 bg-[#69788F]" />
            </div>

            <div className="mt-4 grid grid-cols-2 gap-4">

              <div>
                <span className="block text-[10px] uppercase tracking-wider text-[#E8D5A7]">
                  Initial tranche
                </span>

                <p className="mt-2 font-display text-[21px] font-semibold">
                  ₹50,000
                </p>

                <p className="mt-1 text-[10px] text-[#AEB9CA]">
                  Subject to lender approval
                </p>
              </div>

              <div>
                <span className="block text-[10px] uppercase tracking-wider text-[#AEB9CA]">
                  Conditional tranche
                </span>

                <p className="mt-2 font-display text-[21px] font-semibold">
                  ₹50,000
                </p>

                <p className="mt-1 text-[10px] text-[#AEB9CA]">
                  Subject to later review
                </p>
              </div>

            </div>

            <div className="mt-7 border-t border-[#33415A] pt-5">
              <div className="flex items-start gap-3">
                <ShieldCheck
                  size={18}
                  className="mt-0.5 shrink-0 text-[#E8D5A7]"
                />

                <p className="text-[11px] leading-6 text-[#B8C1D0]">
                  AI supports assessment. The lender remains responsible
                  for approval and subsequent disbursement decisions.
                </p>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* WHO USES UDYAMFLOW */}

      <section className="section-pad">
        <div className="wrap">

          <div className="max-w-[620px]">
            <p className="eyebrow">One connected ecosystem</p>

            <h2 className="mt-5 font-display text-[34px] font-semibold leading-[1.2] tracking-[-1.2px] sm:text-[42px]">
              Different roles. A shared view of the journey.
            </h2>

            <p className="mt-5 text-[14px] leading-7 text-[#697386]">
              UdyamFlow is designed to support the people involved
              in a loan, with information and permissions appropriate
              to each role.
            </p>
          </div>

          <div className="mt-12 grid gap-0 border-y border-[#E5DED2] md:grid-cols-3">

            {participants.map((person, index) => {
              const Icon = person.icon;

              return (
                <article
                  key={person.title}
                  className={`py-7 md:px-7 ${
                    index > 0
                      ? "border-t border-[#E5DED2] md:border-l md:border-t-0"
                      : ""
                  }`}
                >
                  <Icon
                    size={23}
                    strokeWidth={1.5}
                    className="text-[#9A742F]"
                  />

                  <h3 className="mt-5 font-display text-[18px] font-semibold">
                    {person.title}
                  </h3>

                  <p className="mt-3 text-[13px] leading-6 text-[#697386]">
                    {person.description}
                  </p>
                </article>
              );
            })}

          </div>

          <p className="mt-5 text-[11px] leading-6 text-[#8992A1]">
            Administrator access is restricted to accounts created
            and authorised by the UdyamFlow team.
          </p>

        </div>
      </section>

      {/* CLOSING CTA */}

      <section className="bg-[#F2EDE4] py-16 sm:py-20">
        <div className="wrap flex flex-col justify-between gap-8 md:flex-row md:items-end">

          <div className="max-w-[650px]">
            <p className="eyebrow">Be part of the journey</p>

            <h2 className="mt-5 font-display text-[34px] font-semibold leading-[1.2] tracking-[-1.2px] sm:text-[42px]">
              Let&apos;s make the lending journey clearer.
            </h2>

            <p className="mt-5 max-w-[550px] text-[14px] leading-7 text-[#697386]">
              Explore the platform, understand how it works and
              see how its different participants fit together.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link href="/register" className="btn-primary">
              Get started
              <ArrowUpRight size={15} />
            </Link>

            <Link href="/login" className="btn-secondary">
              Sign in
              <ArrowRight size={15} />
            </Link>
          </div>

        </div>
      </section>

      {/* FOOTER */}

      <footer className="bg-[#080F1E] py-9 text-white">
        <div className="wrap">

          <div className="flex flex-col justify-between gap-6 border-b border-white/15 pb-7 sm:flex-row sm:items-center">

            <div>
              <p className="font-display text-[17px] font-semibold">
                UdyamFlow
              </p>

              <p className="mt-1 text-[10px] text-[#AEB9CA]">
                Building financial trust. Unlocking business growth.
              </p>
            </div>

            <div className="flex flex-wrap gap-6 text-[11px] text-[#B8C1D0]">
              <Link href="/" className="hover:text-[#E8D5A7]">
                Home
              </Link>

              <Link href="/about" className="hover:text-[#E8D5A7]">
                About
              </Link>

              <Link href="/login" className="hover:text-[#E8D5A7]">
                Sign in
              </Link>

              <Link href="/register" className="hover:text-[#E8D5A7]">
                Register
              </Link>
            </div>

          </div>

          <div className="flex flex-col justify-between gap-3 pt-5 text-[10px] text-[#7F8BA0] sm:flex-row">
            <span>© 2026 UdyamFlow.</span>
            <span>
              Platform concept and illustrative examples.
            </span>
          </div>

        </div>
      </footer>

    </main>
  );
}
