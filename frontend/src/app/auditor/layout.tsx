"use client";

import type { ReactNode } from "react";
import ProtectedRoute from "../../components/auth/ProtectedRoute";

export default function AuditorLayout({ children }: { children: ReactNode }) {
  return <ProtectedRoute requiredRole="AUDITOR">{children}</ProtectedRoute>;
}
