
"use client";

import { useMemo, useState } from "react";
import { Search, FileText } from "lucide-react";
import { adminLoans } from "../../../services/mock/admin-dashboard";

type LoanStatus =
  | "All statuses"
  | "Pending"
  | "Under review"
  | "Approved"
  | "Active"
  | "Rejected";

function formatCurrency(amount: number) {
  return `₹${amount.toLocaleString("en-IN")}`;
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    Pending: "bg-[#F8EFD9] text-[#916B25]",
    "Under review": "bg-[#E8EEF5] text-[#52677F]",
    Approved: "bg-[#E7F1EB] text-[#286648]",
    Active: "bg-[#E7F1EB] text-[#286648]",
    Rejected: "bg-[#F8E9E7] text-[#A64B42]",
  };

  return (
    <span
      className={`px-2.5 py-1 text-[10px] font-semibold ${
        styles[status] ?? "bg-[#ECEBE8] text-[#697386]"
      }`}
    >
      {status}
    </span>
  );
}

export default function AdminLoansPage() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<LoanStatus>("All statuses");

  const filteredLoans = useMemo(() => {
    return adminLoans.filter((loan) => {
      const matchesSearch = [
        loan.id,
        loan.borrower,
        loan.business,
        loan.lender,
      ].some((value) =>
        value.toLowerCase().includes(search.toLowerCase())
      );

      const matchesStatus =
        status === "All statuses" || loan.status === status;

      return matchesSearch && matchesStatus;
    });
  }, [search, status]);

  return (
    <div className="space-y-7">

      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[.15em] text-[#9A742F]">
            Platform management
          </p>

          <h2 className="mt-3 font-display text-[27px] font-semibold tracking-[-1px]">
            Loan management
          </h2>

          <p className="mt-2 text-[13px] text-[#697386]">
            Monitor loan applications and their lifecycle across the platform.
          </p>
        </div>

        <span className="border border-[#E5DED2] bg-white px-3 py-2 text-[10px] font-semibold uppercase tracking-wider text-[#697386]">
          Synthetic demo data
        </span>
      </section>

      {/* Loan summary */}

      <section className="grid gap-4 sm:grid-cols-3">
        {[
          {
            label: "Total records",
            count: adminLoans.length,
          },
          {
            label: "Awaiting review",
            count: adminLoans.filter(
              (loan) =>
                loan.status === "Pending" ||
                loan.status === "Under review"
            ).length,
          },
          {
            label: "Active loans",
            count: adminLoans.filter(
              (loan) => loan.status === "Active"
            ).length,
          },
        ].map((item) => (
          <article
            key={item.label}
            className="border border-[#E5DED2] bg-white p-5"
          >
            <p className="text-[11px] text-[#697386]">
              {item.label}
            </p>

            <p className="mt-3 font-display text-[27px] font-semibold">
              {item.count}
            </p>
          </article>
        ))}
      </section>

      {/* Loans table */}

      <section className="border border-[#E5DED2] bg-white">

        <div className="border-b border-[#E5DED2] p-5 sm:p-6">

          <h3 className="font-display text-[16px] font-semibold">
            Platform loan records
          </h3>

          <p className="mt-1 text-[11px] text-[#8992A1]">
            Search by loan ID, borrower, business or lender.
          </p>

          <div className="mt-5 grid gap-3 md:grid-cols-[1fr_200px]">

            <div className="relative">
              <Search
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8992A1]"
              />

              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search loan records..."
                aria-label="Search loans"
                className="h-11 w-full border border-[#E5DED2] bg-[#FCF9F4] pl-10 pr-3 text-[12px] outline-none focus:border-[#C59B43]"
              />
            </div>

            <select
              value={status}
              onChange={(event) =>
                setStatus(event.target.value as LoanStatus)
              }
              aria-label="Filter loans by status"
              className="h-11 border border-[#E5DED2] bg-[#FCF9F4] px-3 text-[12px] outline-none focus:border-[#C59B43]"
            >
              <option>All statuses</option>
              <option>Pending</option>
              <option>Under review</option>
              <option>Approved</option>
              <option>Active</option>
              <option>Rejected</option>
            </select>
          </div>

        </div>

        <div className="overflow-x-auto">

          <table className="w-full min-w-[900px] border-collapse text-left">

            <thead>
              <tr className="border-b border-[#E5DED2] bg-[#FBF9F5]">
                {[
                  "Loan ID",
                  "Borrower",
                  "Business",
                  "Lender",
                  "Requested",
                  "Submitted",
                  "Status",
                ].map((heading) => (
                  <th
                    key={heading}
                    className="px-5 py-4 text-[10px] font-bold uppercase tracking-wider text-[#8992A1]"
                  >
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {filteredLoans.map((loan) => (
                <tr
                  key={loan.id}
                  className="border-b border-[#EEEAE3] transition hover:bg-[#FCF9F4]"
                >
                  <td className="px-5 py-4 font-display text-[11px] font-semibold text-[#9A742F]">
                    {loan.id}
                  </td>

                  <td className="px-5 py-4 text-[12px] font-semibold text-[#0B162C]">
                    {loan.borrower}
                  </td>

                  <td className="px-5 py-4 text-[11px] text-[#697386]">
                    {loan.business}
                  </td>

                  <td className="px-5 py-4 text-[11px] text-[#697386]">
                    {loan.lender}
                  </td>

                  <td className="px-5 py-4 text-[12px] font-semibold">
                    {formatCurrency(loan.requested)}
                  </td>

                  <td className="px-5 py-4 text-[11px] text-[#697386]">
                    {loan.submitted}
                  </td>

                  <td className="px-5 py-4">
                    <StatusBadge status={loan.status} />
                  </td>
                </tr>
              ))}
            </tbody>

          </table>

          {filteredLoans.length === 0 && (
            <div className="px-5 py-16 text-center">
              <FileText
                size={25}
                className="mx-auto text-[#A9A195]"
              />

              <p className="mt-4 text-[13px] font-semibold">
                No matching loan records
              </p>

              <p className="mt-2 text-[11px] text-[#8992A1]">
                Try another search term or status.
              </p>
            </div>
          )}

        </div>

        <div className="border-t border-[#E5DED2] px-5 py-4">
          <p className="text-[10px] text-[#8992A1]">
            Showing {filteredLoans.length} of {adminLoans.length} demo records.
          </p>
        </div>

      </section>

      <p className="text-[11px] leading-6 text-[#8992A1]">
        This page is for platform monitoring. Loan approval, rejection
        and disbursement decisions remain within the authorised lender
        workflow.
      </p>

    </div>
  );
}
