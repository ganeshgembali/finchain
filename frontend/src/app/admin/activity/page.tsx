import BackendScopeNotice from "../../../components/BackendScopeNotice";

export default function AdminActivityPage() {
  return (
    <BackendScopeNotice
      eyebrow="Platform monitoring"
      title="System activity"
      backHref="/admin/dashboard"
      backLabel="Back to overview"
      description="The current API contract does not include an audit-event or system-activity feed endpoint. Loan status and blockchain audit information are available on the documented loan routes; a general activity timeline is not available yet."
    />
  );
}
