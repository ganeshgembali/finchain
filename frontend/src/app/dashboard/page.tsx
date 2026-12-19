"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "../../components/auth/AuthProvider";
import { getDashboardPath } from "../../lib/auth/routes";

export default function DashboardRedirectPage() {
  const router = useRouter();
  const { user, isLoading } = useAuth();

  useEffect(() => {
    if (isLoading) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    router.replace(getDashboardPath(user.role));
  }, [isLoading, router, user]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#FCF9F4] px-6 text-[#0B162C]">
      <div className="flex items-center gap-3 border border-[#E5DED2] bg-white px-5 py-4 shadow-sm">
        <span className="h-2.5 w-2.5 animate-pulse bg-[#C59B43]" />
        <span className="text-[12px] font-medium text-[#697386]">
          Opening your UdyamFlow workspace...
        </span>
      </div>
    </main>
  );
}
