import type { UserRole } from "./client";

export function getDashboardPath(role: UserRole): string {
  switch (role) {
    case "BORROWER":
      return "/borrower";
    case "LENDER":
      return "/lender/dashboard";
    case "ADMIN":
      return "/admin/dashboard";
    case "AUDITOR":
      return "/auditor/dashboard";
  }
}
