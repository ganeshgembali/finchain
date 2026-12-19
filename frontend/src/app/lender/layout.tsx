"use client";

import type { ReactNode } from "react";
import LenderDashboardShell from "../../components/dashboard/LenderDashboardShell";
import ProtectedRoute from "../../components/auth/ProtectedRoute";
import { useAuth } from "../../components/auth/AuthProvider";

export default function LenderLayout({ children }: { children: ReactNode }) {
  const { user } = useAuth();

  return (
    <ProtectedRoute requiredRole="LENDER">
      <LenderDashboardShell userName={user?.name}>
        {children}
      </LenderDashboardShell>
    </ProtectedRoute>
  );
}
