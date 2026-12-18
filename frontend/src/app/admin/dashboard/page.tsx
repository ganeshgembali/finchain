
"use client";

import Link from "next/link";

import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  FileText,
  Users,
  WalletCards,
  UserPlus,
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

import {
  adminMetrics,
  platformTrend,
  roleDistribution,
  adminActivities,
} from "../../../services/mock/admin-dashboard";

const colors = ["#C59B43", "#627791", "#1B6B4A", "#8992A1"];

function ActivityBadge({ category }: { category: string }) {
  const styles: Record<string, string> = {
    Loan: "bg-[#F8EFD9] text-[#916B25]",
    User: "bg-[#E8EEF5] text-[#52677F]",
    Audit: "bg-[#E7F1EB] text-[#286648]",
    Authentication: "bg-[#F0EAF5] text-[#765A91]",
  };

  return (
    <span
      className={`inline-flex px-2.5 py-1 text-[10px] font-semibold ${
        styles[category] ?? "bg-[#ECEBE8] text-[#697386]"
      }`}
    >
      {category}
    </span>
  );
}

export default function AdminDashboardPage() {
  return (
    <div className="space-y-8">

      {/* INTRODUCTION */}

      <section className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">

        <div>
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[#C59B43]" />

            <p className="text-[10px] font-bold uppercase tracking-[.15em] text-[#9A742F]">
              Platform administration
            </p>
          </div>

          <h2 className="mt-3 font-display text-[27px] font-semibold tracking-[-1px] sm:text-[32px]">
            Platform overview
          </h2>

          <p className="mt-2 text-[13px] text-[#697386]">
            Monitor users, loan activity and platform operations.
          </p>
        </div>

        <span className="flex items-center gap-2 self-start border border-[#E5DED2] bg-white px-3 py-2 text-[10px] font-semibold uppercase tracking-wider text-[#697386] sm:self-auto">
          <span className="h-2 w-2 bg-[#C59B43]" />
          Synthetic demo data
        </span>

      </section>

      {/* METRICS */}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

        {adminMetrics.map((metric, index) => {
          const icons = [Users, UserPlus, FileText, WalletCards];
          const Icon = icons[index];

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

      {/* TRENDS AND ROLE DISTRIBUTION */}

      <section className="grid gap-5 xl:grid-cols-[1.5fr_.8fr]">

        {/* Platform trend */}

        <article className="min-w-0 border border-[#E5DED2] bg-white p-5 sm:p-6">

          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="font-display text-[16px] font-semibold">
                Platform growth
              </h3>

              <p className="mt-1 text-[11px] text-[#8992A1]">
                New users and loan applications
              </p>
            </div>

            <span className="border border-[#E5DED2] px-3 py-2 text-[10px] font-semibold text-[#697386]">
              Last 6 months
            </span>
          </div>

          <div className="mt-7 h-[265px] w-full">

            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={platformTrend}
                margin={{
                  top: 10,
                  right: 8,
                  left: -18,
                  bottom: 0,
                }}
              >
                <defs>
                  <linearGradient
                    id="adminUsersGradient"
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
                  tick={{ fill: "#8992A1", fontSize: 11 }}
                  dy={10}
                />

                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#8992A1", fontSize: 10 }}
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
                  dataKey="users"
                  name="New users"
                  stroke="#C59B43"
                  strokeWidth={2.5}
                  fill="url(#adminUsersGradient)"
                />

                <Area
                  type="monotone"
                  dataKey="applications"
                  name="Applications"
                  stroke="#1B6B4A"
                  strokeWidth={2}
                  fill="transparent"
                />
              </AreaChart>
            </ResponsiveContainer>

          </div>

          <div className="mt-4 flex flex-wrap gap-5 border-t border-[#E5DED2] pt-4">
            <div className="flex items-center gap-2 text-[10px] text-[#697386]">
              <span className="h-2 w-2 bg-[#C59B43]" />
              New users
            </div>

            <div className="flex items-center gap-2 text-[10px] text-[#697386]">
              <span className="h-2 w-2 bg-[#1B6B4A]" />
              Applications
            </div>
          </div>

        </article>

        {/* User distribution */}

        <article className="border border-[#E5DED2] bg-white p-5 sm:p-6">

          <div>
            <h3 className="font-display text-[16px] font-semibold">
              User distribution
            </h3>

            <p className="mt-1 text-[11px] text-[#8992A1]">
              Accounts by assigned role
            </p>
          </div>

          <div className="mt-7 space-y-6">

            {roleDistribution.map((item, index) => (
              <div key={item.role}>

                <div className="mb-2 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2 w-2"
                      style={{ backgroundColor: colors[index] }}
                    />

                    <span className="text-[11px] text-[#596477]">
                      {item.role}
                    </span>
                  </div>

                  <span className="font-display text-[13px] font-semibold">
                    {item.count.toLocaleString("en-IN")}
                  </span>
                </div>

                <div className="h-[6px] overflow-hidden bg-[#F0EDE7]">
                  <div
                    className="h-full"
                    style={{
                      width: `${item.percentage}%`,
                      backgroundColor: colors[index],
                    }}
                  />
                </div>
              </div>
            ))}

          </div>

          <Link
            href="/admin/users"
            className="mt-8 inline-flex items-center gap-2 border-t border-[#E5DED2] pt-5 text-[11px] font-bold text-[#9A742F] hover:text-[#0B162C]"
          >
            Manage users
            <ArrowRight size={14} />
          </Link>

        </article>
      </section>

      {/* RECENT ACTIVITY */}

      <section className="border border-[#E5DED2] bg-white">

        <div className="flex flex-col justify-between gap-4 border-b border-[#E5DED2] p-5 sm:flex-row sm:items-center sm:px-6">

          <div>
            <h3 className="font-display text-[16px] font-semibold">
              Recent platform activity
            </h3>

            <p className="mt-1 text-[11px] text-[#8992A1]">
              Latest illustrative system events
            </p>
          </div>

          <Link
            href="/admin/activity"
            className="inline-flex items-center gap-2 text-[11px] font-bold text-[#9A742F] hover:text-[#0B162C]"
          >
            View activity
            <ArrowUpRight size={14} />
          </Link>

        </div>

        <div className="divide-y divide-[#EEEAE3]">

          {adminActivities.slice(0, 4).map((activity) => (
            <div
              key={activity.id}
              className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 sm:px-6"
            >

              <div className="flex min-w-0 items-start gap-3">

                <span className="grid h-9 w-9 shrink-0 place-items-center bg-[#F3EFE7] text-[#9A742F]">
                  <Activity size={17} />
                </span>

                <div className="min-w-0">
                  <p className="text-[12px] font-semibold text-[#0B162C]">
                    {activity.action}
                  </p>

                  <p className="mt-1 text-[10px] text-[#8992A1]">
                    {activity.actor} · {activity.target}
                  </p>
                </div>

              </div>

              <div className="flex items-center gap-3">
                <ActivityBadge category={activity.category} />

                <span className="text-[10px] text-[#8992A1]">
                  {activity.time}
                </span>
              </div>
            </div>
          ))}

        </div>

      </section>

      {/* QUICK ACCESS */}

      <section>
        <div className="mb-4">
          <h3 className="font-display text-[16px] font-semibold">
            Administration
          </h3>

          <p className="mt-1 text-[11px] text-[#8992A1]">
            Access the main platform management areas.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-3">

          {[
            {
              title: "User management",
              description: "Inspect registered accounts and roles.",
              href: "/admin/users",
              icon: Users,
            },
            {
              title: "Loan management",
              description: "Monitor platform loan records.",
              href: "/admin/loans",
              icon: FileText,
            },
            {
              title: "System activity",
              description: "Review activity and event history.",
              href: "/admin/activity",
              icon: Activity,
            },
          ].map((item) => {
            const Icon = item.icon;

            return (
              <Link
                key={item.href}
                href={item.href}
                className="group flex items-center justify-between border border-[#E5DED2] bg-white p-5 transition hover:border-[#C59B43]"
              >
                <div className="flex items-center gap-4">
                  <span className="grid h-10 w-10 place-items-center bg-[#F3EFE7] text-[#9A742F]">
                    <Icon size={19} />
                  </span>

                  <div>
                    <h4 className="text-[12px] font-semibold">
                      {item.title}
                    </h4>

                    <p className="mt-1 text-[10px] text-[#8992A1]">
                      {item.description}
                    </p>
                  </div>
                </div>

                <ArrowUpRight
                  size={16}
                  className="text-[#9A742F] transition-transform group-hover:-translate-y-1 group-hover:translate-x-1"
                />
              </Link>
            );
          })}

        </div>
      </section>

      <p className="text-center text-[10px] text-[#A0A6B0]">
        UdyamFlow administration · All displayed figures are synthetic demo data.
      </p>

    </div>
  );
}
