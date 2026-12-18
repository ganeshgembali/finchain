
import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "../../lib/auth/server";

const dashboardRoutes = {
  borrower: "/borrower/dashboard",
  lender: "/lender/dashboard",
  admin: "/admin/dashboard",
  auditor: "/auditor/dashboard",
} as const;

export default async function DashboardRedirectPage() {
  const user = await getAuthenticatedUser();

  if (!user) {
    redirect("/login");
  }

  redirect(dashboardRoutes[user.role]);
}
