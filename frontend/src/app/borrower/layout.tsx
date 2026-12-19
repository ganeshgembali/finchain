"use client";

import type { ReactNode } from "react";
import ProtectedRoute from "../../components/auth/ProtectedRoute";
import BorrowerShell from "../../components/borrower/BorrowerShell";

export default function BorrowerLayout({ children }: { children: ReactNode }) {
  return (
    <ProtectedRoute requiredRole="BORROWER">
      <BorrowerShell>{children}</BorrowerShell>
    </ProtectedRoute>
  );
}
