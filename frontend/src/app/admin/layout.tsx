"use client";

import type { ReactNode } from "react";
import AdminDashboardShell from "../../components/dashboard/AdminDashboardShell";
import ProtectedRoute from "../../components/auth/ProtectedRoute";
import { useAuth } from "../../components/auth/AuthProvider";

export default function AdminLayout({ children }: { children: ReactNode }) {
  const { user } = useAuth();

  return (
    <ProtectedRoute requiredRole="ADMIN">
      <AdminDashboardShell userName={user?.name}>
        {children}
      </AdminDashboardShell>
    </ProtectedRoute>
  );
}
