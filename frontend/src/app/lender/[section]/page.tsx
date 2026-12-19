
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowRight,
  FileSearch,
  WalletCards,
  CalendarCheck,
} from "lucide-react";

export const instant = false;

const sections = {
  applications: {
    title: "Application workspace",
    description:
      "Review pending and submitted loan applications, inspect borrower information and open individual application reviews.",
    icon: FileSearch,
    features: [
      "Pending applications",
      "All applications",
      "Application review",
      "AI risk analysis",
      "Lender approval and rejection",
    ],
  },
  disbursements: {
    title: "Progressive disbursements",
    description:
      "Disbursement and tranche execution are not exposed by the current backend contract. This route is a navigation placeholder only; it does not process or simulate fund movement.",
    icon: WalletCards,
    features: [
      "Initial tranche tracking",
      "Conditional tranche tracking",
      "Milestone verification",
      "Lender disbursement authorisation",
    ],
  },
  repayments: {
    title: "Repayment monitoring",
    description:
      "Repayment schedules, collections and outstanding instalments are not exposed by the current backend contract. This route does not display simulated repayment records.",
    icon: CalendarCheck,
    features: [
      "Repayment schedules",
      "Completed payments",
      "Outstanding instalments",
      "Repayment milestone tracking",
    ],
  },
} as const;

export default async function LenderSectionPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;

  const page = sections[section as keyof typeof sections];

  if (!page) notFound();

  const Icon = page.icon;

  return (
    <div className="mx-auto max-w-[1100px]">

      <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[.15em] text-[#9A742F]">
        <span className="h-px w-7 bg-[#C59B43]" />
        Lender workspace
      </div>

      <div className="mt-5 flex items-start gap-4">
        <span className="grid h-12 w-12 shrink-0 place-items-center border border-[#D8C9A8] bg-white text-[#9A742F]">
          <Icon size={22} />
        </span>

        <div>
          <h2 className="font-display text-[27px] font-semibold tracking-[-.8px]">
            {page.title}
          </h2>

          <p className="mt-2 max-w-[620px] text-[13px] leading-6 text-[#697386]">
            {page.description}
          </p>
        </div>
      </div>

      <div className="mt-9 border border-[#E5DED2] bg-white p-6 sm:p-8">
        <p className="text-[10px] font-bold uppercase tracking-[.15em] text-[#9A742F]">
          Planned capabilities · not connected
        </p>

        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {page.features.map((feature, index) => (
            <div
              key={feature}
              className="flex items-start gap-3 border border-[#EEEAE3] bg-[#FCF9F4] p-4"
            >
              <span className="font-display text-[11px] font-semibold text-[#A27C36]">
                {String(index + 1).padStart(2, "0")}
              </span>

              <span className="text-[12px] font-medium text-[#394559]">
                {feature}
              </span>
            </div>
          ))}
        </div>

        <div className="mt-7 border-t border-[#E5DED2] pt-6">
          <p className="text-[12px] leading-6 text-[#697386]">
            The current API supports lender dashboards, application review and lender decisions. It does not expose disbursement or repayment routes. No backend request is made from this page and no funds are moved.
          </p>

          <Link
            href="/lender/dashboard"
            className="mt-5 inline-flex items-center gap-2 text-[12px] font-bold text-[#9A742F] hover:text-[#0B162C]"
          >
            Return to overview
            <ArrowRight size={15} />
          </Link>
        </div>
      </div>

    </div>
  );
}
