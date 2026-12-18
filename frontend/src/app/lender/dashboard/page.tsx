
"use client";

import Link from "next/link";

import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  Clock3,
  Files,
  Wallet,
  CheckCircle2,
  ClipboardList,
} from "lucide-react";

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

import { lenderDashboardDemo } from "../../../services/mock/lender-dashboard";

const metrics = [
  {
    title: "Total applications",
    value: "128",
    description: "Across all statuses",
    icon: Files,
  },
  {
    title: "Pending review",
    value: "18",
    description: "Awaiting lender review",
    icon: Clock3,
  },
  {
    title: "Active loans",
    value: "64",
    description: "Approved loans in progress",
    icon: Activity,
  },
  {
    title: "Total disbursed",
    value: "₹42.8L",
    description: "Illustrative cumulative value",
    icon: Wallet,
  },
];

function formatCurrency(amount: number) {
  return `₹${amount.toLocaleString("en-IN")}`;
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    Pending: "bg-[#F8EFD9] text-[#916B25]",
    "Under review": "bg-[#E8EEF5] text-[#52677F]",
    Approved: "bg-[#E7F1EB] text-[#286648]",
    Rejected: "bg-[#F8E9E7] text-[#A64B42]",
  };

  return (
    <span
      className={`inline-flex whitespace-nowrap px-2.5 py-1 text-[10px] font-semibold ${
        styles[status] ?? "bg-[#ECEBE8] text-[#697386]"
      }`}
    >
      {status}
    </span>
  );
}

export default function LenderDashboardPage() {
  const { applicationTrend, applicationStatus, recentApplications } =
    lenderDashboardDemo;

  return (
    <div className="space-y-8">

      {/* PAGE INTRODUCTION */}

      <section className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">

        <div>
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[#C59B43]" />

            <p className="text-[10px] font-bold uppercase tracking-[.15em] text-[#9A742F]">
              Lender overview
            </p>
          </div>

          <h2 className="mt-3 font-display text-[27px] font-semibold tracking-[-1px] sm:text-[32px]">
            Good afternoon.
          </h2>

          <p className="mt-2 text-[13px] text-[#697386]">
            Here&apos;s an overview of your lending activity.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start border border-[#E5DED2] bg-white px-3 py-2 sm:self-auto">
          <span className="h-2 w-2 rounded-full bg-[#C59B43]" />

          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#697386]">
            Synthetic demo data
          </span>
        </div>

      </section>

      {/* SUMMARY CARDS */}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

        {metrics.map((metric) => {
          const Icon = metric.icon;

          return (
            <article
              key={metric.title}
              className="border border-[#E5DED2] bg-white p-5 transition hover:border-[#D4C39F]"
            >

              <div className="flex items-center justify-between">

                <p className="text-[11px] font-semibold text-[#697386]">
                  {metric.title}
                </p>

                <span className="grid h-9 w-9 place-items-center bg-[#F3EFE7] text-[#9A742F]">
                  <Icon size={18} strokeWidth={1.7} />
                </span>

              </div>

              <p className="mt-5 font-display text-[29px] font-semibold tracking-[-1px] text-[#0B162C]">
                {metric.value}
              </p>

              <p className="mt-2 text-[11px] text-[#8992A1]">
                {metric.description}
              </p>

            </article>
          );
        })}

      </section>

      {/* CHARTS */}

      <section className="grid gap-5 xl:grid-cols-[1.5fr_.8fr]">

        {/* Application trend */}

        <article className="min-w-0 border border-[#E5DED2] bg-white p-5 sm:p-6">

          <div className="flex flex-wrap items-start justify-between gap-3">

            <div>
              <h3 className="font-display text-[16px] font-semibold">
                Application activity
              </h3>

              <p className="mt-1 text-[11px] text-[#8992A1]">
                Monthly applications and approvals
              </p>
            </div>

            <span className="border border-[#E5DED2] px-3 py-2 text-[10px] font-semibold text-[#697386]">
              Last 6 months
            </span>

          </div>

          <div className="mt-7 h-[265px] w-full">

            <ResponsiveContainer width="100%" height="100%">

              <AreaChart
                data={applicationTrend}
                margin={{
                  top: 10,
                  right: 8,
                  left: -18,
                  bottom: 0,
                }}
              >

                <defs>
                  <linearGradient
                    id="applicationsGradient"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop
                      offset="0%"
                      stopColor="#C59B43"
                      stopOpacity={0.2}
                    />

                    <stop
                      offset="95%"
                      stopColor="#C59B43"
                      stopOpacity={0}
                    />
                  </linearGradient>
                </defs>

                <CartesianGrid
                  stroke="#EEEAE3"
                  strokeDasharray="3 3"
                  vertical={false}
                />

                <XAxis
                  dataKey="month"
                  axisLine={false}
                  tickLine={false}
                  tick={{
                    fill: "#8992A1",
                    fontSize: 11,
                  }}
                  dy={10}
                />

                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{
                    fill: "#8992A1",
                    fontSize: 10,
                  }}
                  allowDecimals={false}
                />

                <Tooltip
                  contentStyle={{
                    border: "1px solid #E5DED2",
                    borderRadius: 0,
                    fontSize: 11,
                    background: "#FCF9F4",
                  }}
                  labelStyle={{
                    color: "#0B162C",
                    fontWeight: 600,
                  }}
                />

                <Area
                  type="monotone"
                  dataKey="applications"
                  name="Applications"
                  stroke="#C59B43"
                  strokeWidth={2.5}
                  fill="url(#applicationsGradient)"
                  activeDot={{
                    r: 5,
                    fill: "#C59B43",
                  }}
                />

                <Area
                  type="monotone"
                  dataKey="approved"
                  name="Approved"
                  stroke="#1B6B4A"
                  strokeWidth={2}
                  fill="transparent"
                  activeDot={{
                    r: 4,
                    fill: "#1B6B4A",
                  }}
                />

              </AreaChart>

            </ResponsiveContainer>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-5 border-t border-[#E5DED2] pt-4">

            <div className="flex items-center gap-2 text-[10px] text-[#697386]">
              <span className="h-2 w-2 bg-[#C59B43]" />
              Applications
            </div>

            <div className="flex items-center gap-2 text-[10px] text-[#697386]">
              <span className="h-2 w-2 bg-[#1B6B4A]" />
              Approved
            </div>

          </div>

        </article>

        {/* Application breakdown */}

        <article className="border border-[#E5DED2] bg-white p-5 sm:p-6">

          <div>
            <h3 className="font-display text-[16px] font-semibold">
              Application pipeline
            </h3>

            <p className="mt-1 text-[11px] text-[#8992A1]">
              Distribution by current status
            </p>
          </div>

          <div className="mt-7 space-y-6">

            {applicationStatus.map((item, index) => {
              const colors = [
                "#C59B43",
                "#6B7E98",
                "#1B6B4A",
                "#B86A60",
              ];

              return (
                <div key={item.label}>

                  <div className="mb-2 flex items-center justify-between">

                    <div className="flex items-center gap-2">
                      <span
                        className="h-2 w-2"
                        style={{
                          backgroundColor: colors[index],
                        }}
                      />

                      <span className="text-[11px] text-[#596477]">
                        {item.label}
                      </span>
                    </div>

                    <span className="font-display text-[13px] font-semibold">
                      {item.count}
                    </span>

                  </div>

                  <div className="h-[6px] overflow-hidden bg-[#F0EDE7]">
                    <div
                      className="h-full transition-all"
                      style={{
                        width: `${item.percentage}%`,
                        backgroundColor: colors[index],
                      }}
                    />
                  </div>

                </div>
              );
            })}

          </div>

          <div className="mt-8 border-t border-[#E5DED2] pt-5">
            <p className="text-[10px] leading-5 text-[#8992A1]">
              Illustrative distribution. Actual counts will be
              retrieved from the lender dashboard API.
            </p>
          </div>

        </article>

      </section>

      {/* RECENT APPLICATIONS */}

      <section className="border border-[#E5DED2] bg-white">

        <div className="flex flex-col justify-between gap-4 border-b border-[#E5DED2] p-5 sm:flex-row sm:items-center sm:px-6">

          <div>
            <h3 className="font-display text-[16px] font-semibold">
              Recent applications
            </h3>

            <p className="mt-1 text-[11px] text-[#8992A1]">
              Recently submitted loan requests
            </p>
          </div>

          <Link
            href="/lender/applications"
            className="inline-flex items-center gap-2 text-[11px] font-bold text-[#9A742F] transition hover:text-[#0B162C]"
          >
            View all applications
            <ArrowUpRight size={14} />
          </Link>

        </div>

        <div className="overflow-x-auto">

          <table className="w-full min-w-[760px] border-collapse text-left">

            <thead>
              <tr className="border-b border-[#E5DED2] bg-[#FBF9F5]">

                <th className="px-5 py-4 text-[10px] font-bold uppercase tracking-wider text-[#8992A1] sm:px-6">
                  Application ID
                </th>

                <th className="px-5 py-4 text-[10px] font-bold uppercase tracking-wider text-[#8992A1]">
                  Applicant
                </th>

                <th className="px-5 py-4 text-[10px] font-bold uppercase tracking-wider text-[#8992A1]">
                  Business
                </th>

                <th className="px-5 py-4 text-right text-[10px] font-bold uppercase tracking-wider text-[#8992A1]">
                  Requested
                </th>

                <th className="px-5 py-4 text-[10px] font-bold uppercase tracking-wider text-[#8992A1]">
                  Submitted
                </th>

                <th className="px-5 py-4 text-[10px] font-bold uppercase tracking-wider text-[#8992A1]">
                  Status
                </th>

              </tr>
            </thead>

            <tbody>

              {recentApplications.map((application) => (
                <tr
                  key={application.id}
                  className="border-b border-[#EEEAE3] transition hover:bg-[#FCF9F4]"
                >

                  <td className="px-5 py-4 font-display text-[11px] font-semibold text-[#9A742F] sm:px-6">
                    {application.id}
                  </td>

                  <td className="px-5 py-4 text-[12px] font-semibold text-[#0B162C]">
                    {application.applicant}
                  </td>

                  <td className="px-5 py-4 text-[12px] text-[#697386]">
                    {application.business}
                  </td>

                  <td className="px-5 py-4 text-right font-display text-[12px] font-semibold">
                    {formatCurrency(application.amount)}
                  </td>

                  <td className="px-5 py-4 text-[11px] text-[#697386]">
                    {application.submitted}
                  </td>

                  <td className="px-5 py-4">
                    <StatusBadge status={application.status} />
                  </td>

                </tr>
              ))}

            </tbody>

          </table>
        </div>

        <div className="flex flex-col justify-between gap-2 border-t border-[#E5DED2] px-5 py-4 sm:flex-row sm:items-center sm:px-6">

          <p className="text-[10px] text-[#8992A1]">
            Showing 4 illustrative applications.
          </p>

          <Link
            href="/lender/applications"
            className="inline-flex items-center gap-2 text-[10px] font-bold text-[#9A742F] hover:text-[#0B162C]"
          >
            Open application workspace
            <ArrowRight size={13} />
          </Link>

        </div>

      </section>

      {/* QUICK ACCESS */}

      <section>
        <div className="mb-4">
          <h3 className="font-display text-[16px] font-semibold">
            Loan management
          </h3>

          <p className="mt-1 text-[11px] text-[#8992A1]">
            Navigate to your key operational workflows.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">

          <Link
            href="/lender/disbursements"
            className="group flex items-center justify-between border border-[#E5DED2] bg-white p-5 transition hover:border-[#C59B43]"
          >

            <div className="flex items-center gap-4">

              <span className="grid h-11 w-11 place-items-center bg-[#F3EFE7] text-[#9A742F]">
                <Wallet size={20} />
              </span>

              <div>
                <h4 className="text-[13px] font-semibold">
                  Progressive disbursements
                </h4>

                <p className="mt-1 text-[11px] text-[#8992A1]">
                  Manage authorised loan tranches.
                </p>
              </div>

            </div>

            <ArrowUpRight
              size={17}
              className="text-[#9A742F] transition-transform group-hover:-translate-y-1 group-hover:translate-x-1"
            />

          </Link>

          <Link
            href="/lender/repayments"
            className="group flex items-center justify-between border border-[#E5DED2] bg-white p-5 transition hover:border-[#C59B43]"
          >

            <div className="flex items-center gap-4">

              <span className="grid h-11 w-11 place-items-center bg-[#F3EFE7] text-[#9A742F]">
                <CheckCircle2 size={20} />
              </span>

              <div>
                <h4 className="text-[13px] font-semibold">
                  Repayment monitoring
                </h4>

                <p className="mt-1 text-[11px] text-[#8992A1]">
                  Monitor repayment activity and milestones.
                </p>
              </div>

            </div>

            <ArrowUpRight
              size={17}
              className="text-[#9A742F] transition-transform group-hover:-translate-y-1 group-hover:translate-x-1"
            />

          </Link>

        </div>
      </section>

      <p className="text-center text-[10px] text-[#A0A6B0]">
        UdyamFlow lender workspace · All displayed figures are synthetic demo data.
      </p>

    </div>
  );
}
