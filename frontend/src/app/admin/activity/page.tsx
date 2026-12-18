
"use client";

import { useMemo, useState } from "react";

import {
  Activity,
  Search,
  ShieldCheck,
  UserRound,
  FileText,
  LockKeyhole,
} from "lucide-react";

import { adminActivities } from "../../../services/mock/admin-dashboard";

type ActivityCategory =
  | "All categories"
  | "Loan"
  | "User"
  | "Audit"
  | "Authentication";

const categoryIcons: Record<string, typeof Activity> = {
  Loan: FileText,
  User: UserRound,
  Audit: ShieldCheck,
  Authentication: LockKeyhole,
};

const categoryStyles: Record<string, string> = {
  Loan: "bg-[#F8EFD9] text-[#916B25]",
  User: "bg-[#E8EEF5] text-[#52677F]",
  Audit: "bg-[#E7F1EB] text-[#286648]",
  Authentication: "bg-[#F0EAF5] text-[#765A91]",
};

export default function AdminActivityPage() {
  const [search, setSearch] = useState("");
  const [category, setCategory] =
    useState<ActivityCategory>("All categories");

  const filteredActivities = useMemo(() => {
    return adminActivities.filter((item) => {
      const matchesSearch = [
        item.id,
        item.actor,
        item.action,
        item.target,
        item.role,
      ].some((value) =>
        value.toLowerCase().includes(search.toLowerCase())
      );

      const matchesCategory =
        category === "All categories" ||
        item.category === category;

      return matchesSearch && matchesCategory;
    });
  }, [search, category]);

  return (
    <div className="space-y-7">

      {/* INTRODUCTION */}

      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">

        <div>
          <p className="text-[10px] font-bold uppercase tracking-[.15em] text-[#9A742F]">
            Platform monitoring
          </p>

          <h2 className="mt-3 font-display text-[27px] font-semibold tracking-[-1px]">
            System activity
          </h2>

          <p className="mt-2 text-[13px] text-[#697386]">
            Review recorded events across users, loans and platform operations.
          </p>
        </div>

        <span className="border border-[#E5DED2] bg-white px-3 py-2 text-[10px] font-semibold uppercase tracking-wider text-[#697386]">
          Synthetic demo data
        </span>

      </section>

      {/* SUMMARY */}

      <section className="grid gap-4 sm:grid-cols-3">

        {[
          {
            title: "Activity records",
            value: adminActivities.length,
            icon: Activity,
          },
          {
            title: "Loan events",
            value: adminActivities.filter((a) => a.category === "Loan").length,
            icon: FileText,
          },
          {
            title: "System events",
            value: adminActivities.filter(
              (a) =>
                a.category === "Authentication" ||
                a.category === "User"
            ).length,
            icon: LockKeyhole,
          },
        ].map((item) => {
          const Icon = item.icon;

          return (
            <article
              key={item.title}
              className="flex items-center justify-between border border-[#E5DED2] bg-white p-5"
            >
              <div>
                <p className="text-[11px] text-[#697386]">
                  {item.title}
                </p>

                <p className="mt-3 font-display text-[27px] font-semibold">
                  {item.value}
                </p>
              </div>

              <span className="grid h-10 w-10 place-items-center bg-[#F3EFE7] text-[#9A742F]">
                <Icon size={19} />
              </span>
            </article>
          );
        })}

      </section>

      {/* FILTERS */}

      <section className="border border-[#E5DED2] bg-white">

        <div className="border-b border-[#E5DED2] p-5 sm:p-6">

          <h3 className="font-display text-[16px] font-semibold">
            Activity records
          </h3>

          <p className="mt-1 text-[11px] text-[#8992A1]">
            Find events by actor, event description, reference or category.
          </p>

          <div className="mt-5 grid gap-3 md:grid-cols-[1fr_220px]">

            <div className="relative">
              <Search
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8992A1]"
              />

              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search activity records..."
                aria-label="Search activity records"
                className="h-11 w-full border border-[#E5DED2] bg-[#FCF9F4] pl-10 pr-3 text-[12px] outline-none focus:border-[#C59B43]"
              />
            </div>

            <select
              value={category}
              onChange={(event) =>
                setCategory(event.target.value as ActivityCategory)
              }
              aria-label="Filter activity category"
              className="h-11 border border-[#E5DED2] bg-[#FCF9F4] px-3 text-[12px] outline-none focus:border-[#C59B43]"
            >
              <option>All categories</option>
              <option>Loan</option>
              <option>User</option>
              <option>Audit</option>
              <option>Authentication</option>
            </select>

          </div>

        </div>

        {/* ACTIVITY TIMELINE */}

        <div className="p-5 sm:p-6">

          {filteredActivities.length > 0 ? (
            <div className="relative space-y-0">

              {filteredActivities.map((item, index) => {
                const Icon =
                  categoryIcons[item.category] ?? Activity;

                return (
                  <article
                    key={item.id}
                    className="relative flex gap-4 pb-8 last:pb-0"
                  >

                    {/* Timeline connector */}

                    {index !== filteredActivities.length - 1 && (
                      <span className="absolute bottom-0 left-[17px] top-9 w-px bg-[#E5DED2]" />
                    )}

                    {/* Event icon */}

                    <div className="relative z-10 grid h-9 w-9 shrink-0 place-items-center border border-[#E5DED2] bg-[#F8F6F1] text-[#9A742F]">
                      <Icon size={16} />
                    </div>

                    {/* Event details */}

                    <div className="min-w-0 flex-1 border-b border-[#EEEAE3] pb-6 last:border-0 last:pb-0">

                      <div className="flex flex-wrap items-center justify-between gap-2">

                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="text-[12px] font-semibold text-[#0B162C]">
                            {item.action}
                          </h4>

                          <span
                            className={`px-2 py-1 text-[9px] font-semibold ${
                              categoryStyles[item.category] ??
                              "bg-[#ECEBE8] text-[#697386]"
                            }`}
                          >
                            {item.category}
                          </span>
                        </div>

                        <span className="text-[10px] text-[#8992A1]">
                          {item.time}
                        </span>

                      </div>

                      <p className="mt-2 text-[11px] text-[#697386]">
                        Performed by{" "}
                        <span className="font-semibold text-[#394559]">
                          {item.actor}
                        </span>
                        {" "}· {item.role}
                      </p>

                      <div className="mt-3 flex flex-wrap items-center gap-4">
                        <span className="font-display text-[10px] text-[#9A742F]">
                          {item.id}
                        </span>

                        <span className="text-[10px] text-[#8992A1]">
                          Reference: {item.target}
                        </span>

                        <span className="text-[10px] font-semibold text-[#1B6B4A]">
                          {item.status}
                        </span>
                      </div>

                    </div>

                  </article>
                );
              })}

            </div>
          ) : (
            <div className="py-16 text-center">
              <Search
                size={25}
                className="mx-auto text-[#A9A195]"
              />

              <p className="mt-4 text-[13px] font-semibold">
                No activity records found
              </p>

              <p className="mt-2 text-[11px] text-[#8992A1]">
                Try changing your search or category filter.
              </p>
            </div>
          )}

        </div>

        <div className="border-t border-[#E5DED2] px-5 py-4">
          <p className="text-[10px] text-[#8992A1]">
            Showing {filteredActivities.length} of {adminActivities.length} demo events.
          </p>
        </div>

      </section>

      {/* AUDIT NOTE */}

      <div className="flex items-start gap-3 border border-[#E5DED2] bg-[#F2EDE4] p-5">
        <ShieldCheck
          size={18}
          className="mt-0.5 shrink-0 text-[#9A742F]"
        />

        <div>
          <p className="text-[12px] font-semibold text-[#0B162C]">
            Activity records and audit integrity
          </p>

          <p className="mt-2 text-[11px] leading-6 text-[#697386]">
            This prototype displays illustrative activity records.
            In production, events should be retrieved from the backend
            audit service, with server-side timestamps, actor identities,
            event references and appropriate integrity verification.
          </p>
        </div>
      </div>

    </div>
  );
}
