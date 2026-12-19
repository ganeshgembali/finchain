"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle, RefreshCw } from "lucide-react";
import { getDashboardPath } from "../../lib/auth/routes";
import type { UserRole } from "../../lib/auth/client";
import { useAuth } from "./AuthProvider";

export default function ProtectedRoute({
  children,
  requiredRole,
}: {
  children: ReactNode;
  requiredRole: UserRole;
}) {
  const router = useRouter();
  const { user, isLoading, sessionRestoreError, retrySessionRestore } = useAuth();

  useEffect(() => {
    if (isLoading || sessionRestoreError) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    if (user.role !== requiredRole) router.replace(getDashboardPath(user.role));
  }, [isLoading, requiredRole, router, sessionRestoreError, user]);

  if (isLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#FCF9F4] px-6 text-[#0B162C]">
        <div className="flex items-center gap-3 border border-[#E5DED2] bg-white px-5 py-4 shadow-sm">
          <LoaderCircle size={16} className="animate-spin text-[#A27C36]" />
          <span className="text-[12px] font-medium text-[#697386]">Restoring your UdyamFlow session…</span>
        </div>
      </main>
    );
  }

  if (sessionRestoreError) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#FCF9F4] px-6 text-[#0B162C]">
        <section className="w-full max-w-md border border-[#E5DED2] bg-white p-7 shadow-sm">
          <p className="text-[10px] font-bold uppercase tracking-[.16em] text-[#9A742F]">Secure session</p>
          <h1 className="mt-3 text-xl font-semibold">We couldn’t reach the sign-in service</h1>
          <p className="mt-2 text-sm leading-6 text-[#697386]">Your session has not been cleared. Check that the backend is running, then retry.</p>
          <p className="mt-3 break-words border border-[#EEEAE3] bg-[#FCF9F4] p-3 text-xs leading-5 text-[#697386]">{sessionRestoreError}</p>
          <button type="button" onClick={() => void retrySessionRestore()} className="mt-5 inline-flex h-10 items-center gap-2 bg-[#0B162C] px-4 text-xs font-semibold text-white hover:bg-[#182947]">
            <RefreshCw size={13} /> Retry session restore
          </button>
        </section>
      </main>
    );
  }

  if (!user || user.role !== requiredRole) return null;
  return children;
}
