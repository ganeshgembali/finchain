import BackendScopeNotice from "../../../components/BackendScopeNotice";

export default function AdminUsersPage() {
  return (
    <BackendScopeNotice
      eyebrow="Platform administration"
      title="User directory"
      backHref="/admin/dashboard"
      backLabel="Back to overview"
      description="The supplied backend contract does not define an admin user-list, user-detail, role-management or account-status endpoint. Registration and authentication are implemented, but this page cannot retrieve or manage all platform users yet."
    />
  );
}
