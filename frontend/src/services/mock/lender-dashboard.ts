
export const lenderDashboardDemo = {
  applicationTrend: [
    { month: "Jul", applications: 12, approved: 5 },
    { month: "Aug", applications: 18, approved: 8 },
    { month: "Sep", applications: 15, approved: 7 },
    { month: "Oct", applications: 24, approved: 11 },
    { month: "Nov", applications: 21, approved: 12 },
    { month: "Dec", applications: 28, approved: 15 },
  ],

  applicationStatus: [
    { label: "Pending review", count: 18, percentage: 14 },
    { label: "Under review", count: 26, percentage: 20 },
    { label: "Approved", count: 64, percentage: 50 },
    { label: "Rejected", count: 20, percentage: 16 },
  ],

  recentApplications: [
    {
      id: "UDF-2041",
      applicant: "Aarav Kumar",
      business: "Aarav Textiles",
      amount: 100000,
      submitted: "18 Dec 2026",
      status: "Pending",
    },
    {
      id: "UDF-2040",
      applicant: "Meera Sharma",
      business: "Meera Foods",
      amount: 75000,
      submitted: "17 Dec 2026",
      status: "Under review",
    },
    {
      id: "UDF-2039",
      applicant: "Rahul Verma",
      business: "RV Manufacturing",
      amount: 200000,
      submitted: "16 Dec 2026",
      status: "Approved",
    },
    {
      id: "UDF-2038",
      applicant: "Ananya Rao",
      business: "Ananya Handlooms",
      amount: 125000,
      submitted: "15 Dec 2026",
      status: "Pending",
    },
  ],
};
