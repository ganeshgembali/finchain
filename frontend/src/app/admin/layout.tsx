
import { redirect } from "next/navigation";
import AdminDashboardShell from "../../components/dashboard/AdminDashboardShell";
import { getAuthenticatedUser } from "../../lib/auth/server";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getAuthenticatedUser();

  if (!user) {
    redirect("/login");
  }

  if (user.role !== "admin") {
    redirect("/dashboard");
  }

  return (
    <AdminDashboardShell userName={user.name}>
      {children}
    </AdminDashboardShell>
  );
}
