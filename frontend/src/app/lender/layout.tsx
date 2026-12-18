
import { redirect } from "next/navigation";
import LenderDashboardShell from "../../components/dashboard/LenderDashboardShell";
import { getAuthenticatedUser } from "../../lib/auth/server";

export const instant = false;

export default async function LenderLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getAuthenticatedUser();

  if (!user) {
    redirect("/login");
  }

  if (user.role !== "lender") {
    redirect("/dashboard");
  }

  return (
    <LenderDashboardShell userName={user.name}>
      {children}
    </LenderDashboardShell>
  );
}
