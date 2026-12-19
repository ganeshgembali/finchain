"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { useAuth } from "./AuthProvider";

export default function SignOutButton({ compact = false }: { compact?: boolean }) {
  const router = useRouter();
  const { logout } = useAuth();
  const [isSigningOut, setIsSigningOut] = useState(false);

  async function handleSignOut() {
    if (isSigningOut) return;
    setIsSigningOut(true);

    try {
      await logout();
    } catch {
      // Clear the local session and return to login even if the network is unavailable.
    } finally {
      router.replace("/login");
      router.refresh();
      setIsSigningOut(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleSignOut}
      disabled={isSigningOut}
      aria-label="Sign out"
      className="inline-flex items-center gap-2 border border-[#E5DED2] px-3 py-2 text-[10px] font-semibold text-[#697386] transition hover:border-[#C59B43] hover:bg-[#F8F5EF] hover:text-[#0B162C] disabled:cursor-not-allowed disabled:opacity-60"
    >
      <LogOut size={14} />
      {!compact && (
        <span className="hidden sm:inline">
          {isSigningOut ? "Signing out..." : "Sign out"}
        </span>
      )}
    </button>
  );
}
