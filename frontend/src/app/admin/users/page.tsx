
"use client";

import { useMemo, useState } from "react";
import { Search, Users, UserRound, ShieldCheck } from "lucide-react";
import { adminUsers } from "../../../services/mock/admin-dashboard";

type UserRole = "All roles" | "Borrower" | "Lender" | "Auditor" | "Admin";
type UserStatus = "All statuses" | "Active" | "Pending" | "Suspended";

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    Active: "bg-[#E7F1EB] text-[#286648]",
    Pending: "bg-[#F8EFD9] text-[#916B25]",
    Suspended: "bg-[#F8E9E7] text-[#A64B42]",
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

export default function AdminUsersPage() {
  const [search, setSearch] = useState("");
  const [role, setRole] = useState<UserRole>("All roles");
  const [status, setStatus] = useState<UserStatus>("All statuses");

  const filteredUsers = useMemo(() => {
    return adminUsers.filter((user) => {
      const matchesSearch = [
        user.id,
        user.name,
        user.email,
      ].some((value) =>
        value.toLowerCase().includes(search.toLowerCase())
      );

      const matchesRole =
        role === "All roles" || user.role === role;

      const matchesStatus =
        status === "All statuses" || user.status === status;

      return matchesSearch && matchesRole && matchesStatus;
    });
  }, [search, role, status]);

  return (
    <div className="space-y-7">

      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[.15em] text-[#9A742F]">
            Platform management
          </p>

          <h2 className="mt-3 font-display text-[27px] font-semibold tracking-[-1px]">
            Users
          </h2>

          <p className="mt-2 text-[13px] text-[#697386]">
            Review registered accounts, assigned roles and account status.
          </p>
        </div>

        <span className="flex items-center gap-2 border border-[#E5DED2] bg-white px-3 py-2 text-[10px] font-semibold uppercase tracking-wider text-[#697386]">
          <span className="h-2 w-2 bg-[#C59B43]" />
          Synthetic demo data
        </span>
      </section>

      {/* Summary */}

      <section className="grid gap-4 sm:grid-cols-3">
        {[
          {
            label: "Total accounts",
            value: adminUsers.length.toString(),
            icon: Users,
          },
          {
            label: "Active accounts",
            value: adminUsers.filter((u) => u.status === "Active").length.toString(),
            icon: ShieldCheck,
          },
          {
            label: "Pending accounts",
            value: adminUsers.filter((u) => u.status === "Pending").length.toString(),
            icon: UserRound,
          },
        ].map((metric) => {
          const Icon = metric.icon;

          return (
            <article
              key={metric.label}
              className="flex items-center justify-between border border-[#E5DED2] bg-white p-5"
            >
              <div>
                <p className="text-[11px] text-[#697386]">
                  {metric.label}
                </p>

                <p className="mt-3 font-display text-[26px] font-semibold">
                  {metric.value}
                </p>
              </div>

              <span className="grid h-10 w-10 place-items-center bg-[#F3EFE7] text-[#9A742F]">
                <Icon size={19} />
              </span>
            </article>
          );
        })}
      </section>

      {/* User table */}

      <section className="border border-[#E5DED2] bg-white">

        <div className="border-b border-[#E5DED2] p-5 sm:p-6">
          <h3 className="font-display text-[16px] font-semibold">
            Registered accounts
          </h3>

          <p className="mt-1 text-[11px] text-[#8992A1]">
            Search and filter the account directory.
          </p>

          <div className="mt-5 grid gap-3 md:grid-cols-[1fr_180px_180px]">

            <div className="relative">
              <Search
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8992A1]"
              />

              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search name, email or user ID..."
                aria-label="Search users"
                className="h-11 w-full border border-[#E5DED2] bg-[#FCF9F4] pl-10 pr-3 text-[12px] outline-none focus:border-[#C59B43]"
              />
            </div>

            <select
              value={role}
              onChange={(event) => setRole(event.target.value as UserRole)}
              aria-label="Filter by role"
              className="h-11 border border-[#E5DED2] bg-[#FCF9F4] px-3 text-[12px] outline-none focus:border-[#C59B43]"
            >
              <option>All roles</option>
              <option>Borrower</option>
              <option>Lender</option>
              <option>Auditor</option>
              <option>Admin</option>
            </select>

            <select
              value={status}
              onChange={(event) => setStatus(event.target.value as UserStatus)}
              aria-label="Filter by account status"
              className="h-11 border border-[#E5DED2] bg-[#FCF9F4] px-3 text-[12px] outline-none focus:border-[#C59B43]"
            >
              <option>All statuses</option>
              <option>Active</option>
              <option>Pending</option>
              <option>Suspended</option>
            </select>

          </div>
        </div>

        <div className="overflow-x-auto">

          <table className="w-full min-w-[760px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[#E5DED2] bg-[#FBF9F5]">
                {[
                  "User",
                  "User ID",
                  "Role",
                  "Joined",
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
              {filteredUsers.map((user) => (
                <tr
                  key={user.id}
                  className="border-b border-[#EEEAE3] transition hover:bg-[#FCF9F4]"
                >
                  <td className="px-5 py-4">
                    <p className="text-[12px] font-semibold text-[#0B162C]">
                      {user.name}
                    </p>
                    <p className="mt-1 text-[10px] text-[#8992A1]">
                      {user.email}
                    </p>
                  </td>

                  <td className="px-5 py-4 font-display text-[11px] text-[#9A742F]">
                    {user.id}
                  </td>

                  <td className="px-5 py-4 text-[11px] text-[#596477]">
                    {user.role}
                  </td>

                  <td className="px-5 py-4 text-[11px] text-[#697386]">
                    {user.joined}
                  </td>

                  <td className="px-5 py-4">
                    <StatusBadge status={user.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {filteredUsers.length === 0 && (
            <div className="px-5 py-16 text-center">
              <Search
                size={25}
                className="mx-auto text-[#A9A195]"
              />
              <p className="mt-4 text-[13px] font-semibold">
                No matching users found
              </p>
              <p className="mt-2 text-[11px] text-[#8992A1]">
                Try changing your search or filters.
              </p>
            </div>
          )}

        </div>

        <div className="border-t border-[#E5DED2] px-5 py-4">
          <p className="text-[10px] text-[#8992A1]">
            Showing {filteredUsers.length} of {adminUsers.length} demo accounts.
          </p>
        </div>

      </section>
    </div>
  );
}
