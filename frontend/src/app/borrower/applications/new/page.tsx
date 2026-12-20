"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useForm, type SubmitHandler } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  CircleAlert,
  ClipboardCheck,
  IndianRupee,
  ShieldCheck,
  Wallet,
  Info,
  LoaderCircle,
} from "lucide-react";
import { useAuth } from "../../../../components/auth/AuthProvider";
import { borrowerProducts, createLocalLoan, getBorrowerWorkspace, saveSharedLoanApplication, updateBorrowerWorkspace } from "../../../../lib/borrower/workspace";
import {
  getBorrowerProfile,
  getLoanProducts,
  submitLoanApplication,
  type BorrowerProfile,
  type LoanProduct,
  type LoanRecord,
} from "../../../../lib/api/udyamflow";

const applicationSchema = z.object({
  productId: z.string().min(1, "Choose a loan product."),
  requestedAmount: z.number({ error: "Enter a valid loan amount." }).int("Enter a whole amount in INR." ).positive("Amount must be greater than zero."),
  tenureMonths: z.string().min(1, "Choose a repayment tenure."),
  purposeCategory: z.string().min(1, "Choose a loan purpose."),
  purposeDetails: z.string().trim().min(3, "Explain how you will use the funds.").max(450, "Keep your explanation within 450 characters."),
  cibilScore: z.string().optional().refine((value: string | undefined) => !value || (/^\d+$/.test(value) && Number(value) >= 300 && Number(value) <= 900), "Enter a whole CIBIL score between 300 and 900, or leave it blank."),
});

type ApplicationValues = z.infer<typeof applicationSchema>;
type PageStep = "details" | "review" | "submitted";

const formatINR = (amount: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);

const inputClass =
  "mt-2 w-full border border-[#DCD4C7] bg-white px-4 py-3 text-[12px] text-[#0B162C] outline-none transition placeholder:text-[#A1A6AF] focus:border-[#C59B43] focus:ring-2 focus:ring-[#C59B43]/10 disabled:bg-[#F4F1EB] disabled:text-[#697386]";
const labelClass = "text-[11px] font-semibold text-[#0B162C]";

function FieldError({ children }: { children?: string }) {
  if (!children) return null;
  return (
    <p className="mt-2 flex items-center gap-1.5 text-[10px] text-[#B54736]">
      <CircleAlert size={12} /> {children}
    </p>
  );
}

function SectionHeading({ number, title, description }: { number: string; title: string; description: string }) {
  return (
    <div className="mb-6 flex items-start gap-4">
      <div className="grid h-9 w-9 shrink-0 place-items-center border border-[#E5DED2] bg-[#F4EFE6] text-[11px] font-semibold text-[#94702B]">{number}</div>
      <div>
        <h2 className="text-[17px] font-semibold text-[#0B162C]" style={{ fontFamily: "Sora, sans-serif" }}>{title}</h2>
        <p className="mt-1 text-[11px] leading-5 text-[#697386]">{description}</p>
      </div>
    </div>
  );
}

function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  return "Something went wrong. Please try again.";
}

export default function NewLoanApplicationPage() {
  const { authorizedFetch, isDemoSession, user } = useAuth();
  const [step, setStep] = useState<PageStep>("details");
  const [products, setProducts] = useState<LoanProduct[]>([]);
  const [profile, setProfile] = useState<BorrowerProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [application, setApplication] = useState<ApplicationValues | null>(null);
  const [submittedLoan, setSubmittedLoan] = useState<LoanRecord | null>(null);
  const [submissionMessage, setSubmissionMessage] = useState("");
  const [confirmed, setConfirmed] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<ApplicationValues>({
    resolver: zodResolver(applicationSchema),
    mode: "onTouched",
    defaultValues: {
      productId: "",
      requestedAmount: 100000,
      tenureMonths: "12",
      purposeCategory: "Working capital",
      purposeDetails: "",
      cibilScore: "",
    },
  });

  const selectedProductId = watch("productId");
  const requestedAmount = watch("requestedAmount");
  const tenureValue = watch("tenureMonths");
  const selectedProduct = useMemo(
    () => products.find((product) => product.productId === selectedProductId) ?? null,
    [products, selectedProductId],
  );

  useEffect(() => {
    let active = true;
    const prepare = async () => {
      setIsLoading(true);
      setLoadError("");
      const local = getBorrowerWorkspace(user?.id || user?.email || "guest");
      if (isDemoSession) {
        if (!active) return;
        setProducts(borrowerProducts);
        setProfile(local.profile);
        const preferred = borrowerProducts[0];
        setValue("productId", preferred.productId);
        setValue("requestedAmount", Math.min(Math.max(100000, preferred.minimumAmount), preferred.maximumAmount));
        setValue("tenureMonths", String(Math.min(Math.max(12, preferred.minimumTenureMonths), preferred.maximumTenureMonths)));
        setIsLoading(false);
        return;
      }
      try {
        const [productResponse, profileResponse] = await Promise.all([
          getLoanProducts(authorizedFetch),
          getBorrowerProfile(authorizedFetch),
        ]);
        if (!active) return;
        const available = productResponse.data.filter((product) => product.isActive !== false);
        const activeProducts = available.length ? available : borrowerProducts;
        setProducts(activeProducts);
        setProfile(profileResponse.data);
        const preferred = activeProducts.find((product) => product.productId === "SMALL-BIZ") ?? activeProducts[0];
        setValue("productId", preferred.productId);
        setValue("requestedAmount", Math.min(Math.max(100000, preferred.minimumAmount), preferred.maximumAmount));
        setValue("tenureMonths", String(Math.min(Math.max(12, preferred.minimumTenureMonths), preferred.maximumTenureMonths)));
      } catch {
        if (!active) return;
        setProducts(borrowerProducts);
        setProfile(local.profile);
        const preferred = borrowerProducts[0];
        setValue("productId", preferred.productId);
        setValue("requestedAmount", Math.min(Math.max(100000, preferred.minimumAmount), preferred.maximumAmount));
        setValue("tenureMonths", String(Math.min(Math.max(12, preferred.minimumTenureMonths), preferred.maximumTenureMonths)));
      } finally {
        if (active) setIsLoading(false);
      }
    };
    void prepare();
    return () => { active = false; };
  }, [authorizedFetch, isDemoSession, setValue, user?.email, user?.id]);

  const onValid: SubmitHandler<ApplicationValues> = (values) => {
    if (!selectedProduct) {
      setSubmitError("Choose an active loan product before continuing.");
      return;
    }
    const amount = Math.round(values.requestedAmount);
    const tenure = Number(values.tenureMonths);
    if (amount < selectedProduct.minimumAmount || amount > selectedProduct.maximumAmount) {
      setSubmitError(`The selected product accepts ${formatINR(selectedProduct.minimumAmount)}–${formatINR(selectedProduct.maximumAmount)}.`);
      return;
    }
    if (!Number.isInteger(tenure) || tenure < selectedProduct.minimumTenureMonths || tenure > selectedProduct.maximumTenureMonths) {
      setSubmitError(`Choose a tenure between ${selectedProduct.minimumTenureMonths} and ${selectedProduct.maximumTenureMonths} months for this product.`);
      return;
    }
    setSubmitError("");
    setApplication(values);
    setConfirmed(false);
    setStep("review");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSubmitApplication = async () => {
    if (!confirmed || !application || !selectedProduct || isSubmitting) return;
    setIsSubmitting(true);
    setSubmitError("");
    try {
      const purpose = `${application.purposeCategory}: ${application.purposeDetails}`.trim();
      const cibilScore = application.cibilScore?.trim() ? Number(application.cibilScore) : undefined;
      const ownerId = user?.id || user?.email || "guest";
      const ownerEmail = user?.email || "";
      const borrowerName = user?.name || profile?.businessName || "Borrower";
      let loan: LoanRecord;
      let message = "Your application has been submitted and is ready to track.";
      let submissionResponse: Record<string, unknown>;

      if (isDemoSession) {
        loan = createLocalLoan({
          product: selectedProduct,
          requestedAmount: application.requestedAmount,
          tenureMonths: Number(application.tenureMonths),
          purpose,
          ...(cibilScore !== undefined ? { cibilScore } : {}),
        });
        submissionResponse = { data: loan, message, source: "LOCAL_STORAGE" };
        message = "Application saved successfully. You can track it here and the lender can review it from the lender account on this browser.";
      } else {
        try {
          // Keep the exact API submission result locally so the borrower can still
          // track it and the lender can review it without depending on another API read.
          const result = await submitLoanApplication(authorizedFetch, {
            productId: application.productId,
            requestedAmount: application.requestedAmount,
            tenureMonths: Number(application.tenureMonths),
            purpose,
            ...(cibilScore !== undefined ? { cibilScore } : {}),
          });
          loan = result.data;
          submissionResponse = {
            ...(result as unknown as Record<string, unknown>),
            source: "API_RESPONSE",
          };
          message = result.message || message;
        } catch (cause) {
          // The backend is not required for the local demo journey. If it is
          // unavailable, preserve the attempted response/error and save a usable record.
          loan = createLocalLoan({
            product: selectedProduct,
            requestedAmount: application.requestedAmount,
            tenureMonths: Number(application.tenureMonths),
            purpose,
            ...(cibilScore !== undefined ? { cibilScore } : {}),
          });
          submissionResponse = {
            data: loan,
            message: "The API submission could not be completed; the application was saved locally.",
            source: "LOCAL_STORAGE_FALLBACK",
            error: cause instanceof Error ? cause.message : String(cause),
          };
          message = "The application has been saved locally and is visible to both borrower and lender accounts in this browser.";
        }
      }

      const borrowerProfile = profile || getBorrowerWorkspace(ownerId).profile;
      const existingReview = loan.review && typeof loan.review === "object" ? loan.review as Record<string, unknown> : {};
      const existingBorrower = existingReview.borrower && typeof existingReview.borrower === "object" ? existingReview.borrower as Record<string, unknown> : {};
      const existingFinancials = existingReview.financials && typeof existingReview.financials === "object" ? existingReview.financials as Record<string, unknown> : {};
      const sharedLoan = {
        ...loan,
        _localOnly: true as const,
        borrowerId: loan.borrowerId || borrowerProfile.userId || ownerId,
        borrowerOwnerId: ownerId,
        borrowerOwnerEmail: ownerEmail,
        borrowerName,
        borrowerProfileSnapshot: borrowerProfile,
        submissionResponse,
        review: {
          ...existingReview,
          borrower: {
            ...existingBorrower,
            id: borrowerProfile.userId || ownerId,
            name: borrowerName,
            email: ownerEmail,
            phone: user?.mobile || existingBorrower.phone,
            businessName: borrowerProfile.businessName,
            businessType: borrowerProfile.businessType,
            yearsOperating: borrowerProfile.yearsOperating,
            city: borrowerProfile.city,
            state: borrowerProfile.state,
            panMasked: borrowerProfile.panMasked,
            gstinMasked: borrowerProfile.gstinMasked,
          },
          financials: {
            ...existingFinancials,
            monthlyRevenue: borrowerProfile.monthlyRevenue,
            monthlyBusinessExpenses: borrowerProfile.monthlyBusinessExpenses,
            existingMonthlyEmi: borrowerProfile.existingMonthlyEmi,
            estimatedMonthlyCashFlow: borrowerProfile.estimatedMonthlyCashFlow,
          },
          cibil: loan.cibil || existingReview.cibil,
          risk: loan.risk || existingReview.risk,
        },
      };

      // One shared browser-local source of truth feeds both roles.
      saveSharedLoanApplication(sharedLoan);
      updateBorrowerWorkspace(ownerId, (current) => ({
        ...current,
        loans: [sharedLoan, ...current.loans.filter((item) => item.id !== sharedLoan.id)],
      }));
      setSubmittedLoan(sharedLoan);
      setSubmissionMessage(message);
      setStep("submitted");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (cause) {
      setSubmitError(errorMessage(cause));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEdit = () => {
    setStep("details");
    setConfirmed(false);
    setSubmitError("");
  };

  const amount = Number(requestedAmount || 0);
  const tenure = Number(tenureValue || 0);
  const cashFlow = profile?.estimatedMonthlyCashFlow ?? ((profile?.monthlyRevenue ?? 0) - (profile?.monthlyBusinessExpenses ?? 0));

  return (
    <div className="space-y-6 text-[#0B162C]" style={{ fontFamily: "DM Sans, sans-serif" }}>
      <div className="w-full">
        <div className="mb-8 max-w-[760px]">
          <p className="text-[10px] font-semibold uppercase tracking-[2px] text-[#94702B]">Borrower workspace / New application</p>
          <h1 className="mt-4 text-[34px] font-semibold leading-tight tracking-[-1.5px] text-[#0B162C] sm:text-[46px]" style={{ fontFamily: "Sora, sans-serif" }}>
            Give your business<br /><span className="text-[#C59B43]">room to grow.</span>
          </h1>
          <p className="mt-4 max-w-[650px] text-[13px] leading-7 text-[#697386]">
            Your saved borrower profile supplies the business cash-flow details. Choose a loan product, enter the amount and purpose, and submit it for the backend&apos;s automatic risk assessment.
          </p>
        </div>

        <div className="mb-8 flex max-w-[680px] items-center">
          {[{ id: "details", label: "Application details" }, { id: "review", label: "Review information" }, { id: "submitted", label: "Submission result" }].map((item, index) => {
            const complete = (step === "review" && index === 0) || (step === "submitted" && index < 2);
            const active = step === item.id;
            return (
              <div key={item.id} className="flex flex-1 items-center last:flex-none">
                <div className="flex items-center gap-2">
                  <div className={`grid h-8 w-8 shrink-0 place-items-center border text-[10px] font-semibold ${complete ? "border-[#1B6B4A] bg-[#1B6B4A] text-white" : active ? "border-[#C59B43] bg-[#F4EFE6] text-[#94702B]" : "border-[#DCD4C7] bg-white text-[#9A9FA8]"}`}>
                    {complete ? <CheckCircle2 size={14} /> : index + 1}
                  </div>
                  <span className={`hidden text-[10px] font-semibold sm:block ${active || complete ? "text-[#0B162C]" : "text-[#9A9FA8]"}`}>{item.label}</span>
                </div>
                {index !== 2 && <div className="mx-3 h-px flex-1 bg-[#DCD4C7]" />}
              </div>
            );
          })}
        </div>

        {isLoading ? (
          <div className="flex items-center gap-3 border border-[#E5DED2] bg-white p-6 text-[12px] text-[#697386]"><LoaderCircle className="animate-spin" size={17} /> Loading your borrower profile and active loan products…</div>
        ) : loadError ? (
          <div role="alert" className="border border-[#E8C9C3] bg-[#FFF5F2] p-5 text-[12px] leading-6 text-[#9F3028]">
            <div className="flex items-center gap-2 font-semibold"><CircleAlert size={16} /> Unable to prepare your application</div>
            <p className="mt-2">{loadError}</p>
            <p className="mt-2 text-[11px]">Review your business profile and try again. Your saved workspace remains available while the service reconnects.</p>
            <button type="button" onClick={() => window.location.reload()} className="mt-4 border border-[#B54736] px-4 py-2 text-[11px] font-semibold hover:bg-[#FCE9E5]">Retry</button>
          </div>
        ) : step === "submitted" && submittedLoan ? (
          <div className="mx-auto max-w-[820px] border border-[#E5DED2] bg-white p-6 sm:p-10">
            <div className="flex items-start gap-4 border-b border-[#E5DED2] pb-6">
              <div className="grid h-12 w-12 shrink-0 place-items-center border border-[#D9E7DD] bg-[#F4F8F4] text-[#1B6B4A]"><ClipboardCheck size={24} /></div>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[2px] text-[#94702B]">Application submitted</p>
                <h2 className="mt-2 text-[25px] font-semibold text-[#0B162C]" style={{ fontFamily: "Sora, sans-serif" }}>{submissionMessage}</h2>
                <p className="mt-2 text-[11px] leading-6 text-[#697386]">Your application details are saved and ready to track. A lender review is the next decision point.</p>
              </div>
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <div className="border border-[#E5DED2] bg-[#FCF9F4] p-4"><p className="text-[9px] uppercase tracking-wider text-[#697386]">Loan number</p><p className="mt-2 text-[14px] font-semibold text-[#0B162C]">{submittedLoan.loanNumber || submittedLoan.id}</p></div>
              <div className="border border-[#E5DED2] bg-[#FCF9F4] p-4"><p className="text-[9px] uppercase tracking-wider text-[#697386]">Application status</p><p className="mt-2 text-[14px] font-semibold text-[#0B162C]">{submittedLoan.status}</p></div>
              <div className="border border-[#E5DED2] bg-[#FCF9F4] p-4"><p className="text-[9px] uppercase tracking-wider text-[#697386]">Assessment status</p><p className="mt-2 text-[14px] font-semibold text-[#0B162C]">{submittedLoan.assessmentStatus || "PENDING"}</p></div>
              <div className="border border-[#E5DED2] bg-[#FCF9F4] p-4"><p className="text-[9px] uppercase tracking-wider text-[#697386]">Requested amount</p><p className="mt-2 text-[14px] font-semibold text-[#0B162C]">{formatINR(submittedLoan.requestedAmount)}</p></div>
            </div>

            {submittedLoan.assessmentMessage && <div className="mt-5 border border-[#E9DFC9] bg-[#FBF7EF] p-4 text-[11px] leading-6 text-[#776747]"><strong>Assessment note:</strong> {submittedLoan.assessmentMessage}</div>}

            {submittedLoan.risk ? (
              <div className="mt-5 border border-[#D9E7DD] bg-[#F4F8F4] p-5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#1B6B4A]">Backend risk assessment</p>
                <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
                  <div><p className="text-[27px] font-semibold text-[#0B162C]">{(submittedLoan.risk.defaultProbability * 100).toFixed(1)}%</p><p className="text-[10px] text-[#697386]">Estimated default probability</p></div>
                  <span className="border border-[#B9D9C6] bg-white px-3 py-2 text-[11px] font-bold text-[#206542]">{submittedLoan.risk.riskCategory} RISK</span>
                </div>
                {submittedLoan.risk.recommendation && <p className="mt-4 text-[11px] leading-6 text-[#4E6658]">{submittedLoan.risk.recommendation.reason || "The backend returned an advisory recommendation."}</p>}
                {submittedLoan.risk.explanation?.summary && <p className="mt-3 text-[11px] leading-6 text-[#4E6658]">{submittedLoan.risk.explanation.summary}</p>}
                <p className="mt-3 text-[9px] leading-5 text-[#697386]">This estimate is advisory and does not constitute a lending decision. A lender makes the final decision.</p>
              </div>
            ) : (
              <div className="mt-5 border border-[#E9DFC9] bg-[#FBF7EF] p-4 text-[11px] leading-6 text-[#776747]">No completed risk result is available. The backend has retained the application for the status shown above.</div>
            )}

            {submittedLoan.blockchain && (
              <div className="mt-5 border border-[#E5DED2] p-4">
                <p className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-[#94702B]"><ShieldCheck size={14} /> Blockchain audit record</p>
                <p className="mt-2 text-[11px] text-[#697386]">Application anchor: {String((submittedLoan.blockchain as Record<string, unknown>).enabled ? ((submittedLoan.blockchain as Record<string, unknown>).application as Record<string, unknown> | undefined)?.status ?? "Pending" : "Disabled")}</p>
                <p className="mt-1 text-[9px] text-[#8992A1]">This is an audit record only. It does not move funds.</p>
              </div>
            )}

            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/borrower" className="inline-flex items-center gap-2 bg-[#0B162C] px-5 py-3 text-[11px] font-semibold text-white hover:bg-[#132240]">Return to dashboard <ArrowRight size={14} /></Link>
              <Link href="/borrower/loans" className="inline-flex items-center gap-2 border border-[#DCD4C7] px-5 py-3 text-[11px] font-semibold text-[#0B162C] hover:bg-[#F4EFE6]">View loan records</Link>
            </div>
          </div>
        ) : (
          <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_350px]">
            <div className="min-w-0">
              {step === "details" ? (
                <form onSubmit={handleSubmit(onValid)} className="space-y-6" noValidate>
                  <section className="border border-[#E5DED2] bg-white p-5 sm:p-8">
                    <SectionHeading number="01" title="Your saved business profile" description="These financial values come from your borrower profile. The backend copies them into the loan snapshot; do not re-enter them here." />
                    {profile && (
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div><p className="text-[9px] uppercase tracking-wider text-[#697386]">Business</p><p className="mt-1 text-[12px] font-semibold text-[#0B162C]">{profile.businessName}</p></div>
                        <div><p className="text-[9px] uppercase tracking-wider text-[#697386]">Business type</p><p className="mt-1 text-[12px] font-semibold text-[#0B162C]">{profile.businessType}</p></div>
                        <div><p className="text-[9px] uppercase tracking-wider text-[#697386]">Monthly revenue</p><p className="mt-1 text-[12px] font-semibold text-[#0B162C]">{formatINR(profile.monthlyRevenue)}</p></div>
                        <div><p className="text-[9px] uppercase tracking-wider text-[#697386]">Monthly expenses</p><p className="mt-1 text-[12px] font-semibold text-[#0B162C]">{formatINR(profile.monthlyBusinessExpenses)}</p></div>
                        <div><p className="text-[9px] uppercase tracking-wider text-[#697386]">Estimated monthly cash flow</p><p className="mt-1 text-[12px] font-semibold text-[#1B6B4A]">{formatINR(cashFlow)}</p></div>
                        <div><p className="text-[9px] uppercase tracking-wider text-[#697386]">Existing monthly EMI</p><p className="mt-1 text-[12px] font-semibold text-[#0B162C]">{formatINR(profile.existingMonthlyEmi)}</p></div>
                      </div>
                    )}
                    <p className="mt-4 border-l-2 border-[#C59B43] bg-[#FCF9F4] p-3 text-[10px] leading-5 text-[#697386]">Cash flow is calculated by the backend as monthly revenue minus monthly business expenses. It is a business cash-flow proxy, not independently verified personal income.</p>
                  </section>

                  <section className="border border-[#E5DED2] bg-white p-5 sm:p-8">
                    <SectionHeading number="02" title="Funding requirements" description="Select an active loan product and provide the amount, tenure and purpose." />
                    <div className="grid gap-5 sm:grid-cols-2">
                      <div className="sm:col-span-2">
                        <label className={labelClass}>Loan product</label>
                        <div className="relative">
                          <select {...register("productId")} className={`${inputClass} appearance-none pr-10`}>
                            <option value="">Select a loan product</option>
                            {products.map((product) => <option key={product.productId} value={product.productId}>{product.name} ({product.productId})</option>)}
                          </select>
                          <ChevronDown size={15} className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[#697386]" />
                        </div>
                        <FieldError>{errors.productId?.message}</FieldError>
                        {selectedProduct && <p className="mt-2 text-[9px] leading-5 text-[#697386]">Range: {formatINR(selectedProduct.minimumAmount)}–{formatINR(selectedProduct.maximumAmount)} · Tenure: {selectedProduct.minimumTenureMonths}–{selectedProduct.maximumTenureMonths} months</p>}
                      </div>

                      <div>
                        <label className={labelClass}>Requested loan amount (₹)</label>
                        <div className="relative"><IndianRupee size={15} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#94702B]" /><input type="number" min={selectedProduct?.minimumAmount ?? 1} max={selectedProduct?.maximumAmount ?? 1000000} step="1" {...register("requestedAmount", { valueAsNumber: true })} className={`${inputClass} pl-10`} /></div>
                        <FieldError>{errors.requestedAmount?.message}</FieldError>
                      </div>

                      <div>
                        <label className={labelClass}>Preferred loan tenure</label>
                        <div className="relative"><select {...register("tenureMonths")} className={`${inputClass} appearance-none pr-10`}><option value="">Select tenure</option>{Array.from({ length: selectedProduct ? Math.max(0, selectedProduct.maximumTenureMonths - selectedProduct.minimumTenureMonths + 1) : 0 }, (_, index) => selectedProduct!.minimumTenureMonths + index).map((months) => <option key={months} value={String(months)}>{months} months</option>)}</select><ChevronDown size={15} className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[#697386]" /></div>
                        <FieldError>{errors.tenureMonths?.message}</FieldError>
                      </div>

                      <div>
                        <label className={labelClass}>Purpose of loan</label>
                        <div className="relative"><select {...register("purposeCategory")} className={`${inputClass} appearance-none pr-10`}><option value="">Choose purpose</option><option value="Working capital">Working capital</option><option value="Equipment purchase">Equipment purchase</option><option value="Inventory expansion">Inventory expansion</option><option value="Business expansion">Business expansion</option><option value="Infrastructure improvement">Infrastructure improvement</option><option value="Other">Other</option></select><ChevronDown size={15} className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[#697386]" /></div>
                        <FieldError>{errors.purposeCategory?.message}</FieldError>
                      </div>

                      <div className="sm:col-span-2">
                        <label className={labelClass}>Explain how you will use the funds</label>
                        <textarea {...register("purposeDetails")} rows={4} maxLength={450} placeholder="Describe the business requirement and how the funding will support it…" className={`${inputClass} resize-y`} />
                        <FieldError>{errors.purposeDetails?.message}</FieldError>
                      </div>
                    </div>
                  </section>

                  <section className="border border-[#E5DED2] bg-white p-5 sm:p-8">
                    <SectionHeading number="03" title="Optional CIBIL score" description="This is borrower-provided information. It is not a bureau inquiry and is not used by the current ML feature vector." />
                    <div className="max-w-[360px]">
                      <label className={labelClass}>CIBIL score (300–900)</label>
                      <input type="number" inputMode="numeric" min="300" max="900" step="1" {...register("cibilScore")} className={inputClass} placeholder="Leave blank if unavailable" />
                      <FieldError>{errors.cibilScore?.message}</FieldError>
                    </div>
                    <p className="mt-4 flex items-start gap-2 border border-[#E9DFC9] bg-[#FBF7EF] p-3 text-[10px] leading-5 text-[#776747]"><Info size={14} className="mt-0.5 shrink-0" />Any score entered is stored as BORROWER_PROVIDED / UNVERIFIED. UdyamFlow does not fetch a CIBIL report and this value does not change the model prediction.</p>
                  </section>

                  <div className="flex flex-col-reverse justify-between gap-3 sm:flex-row sm:items-center">
                    <Link href="/borrower" className="inline-flex items-center justify-center gap-2 border border-[#DCD4C7] px-5 py-3 text-[11px] font-semibold text-[#697386] transition hover:bg-[#F4EFE6]"><ArrowLeft size={14} /> Cancel</Link>
                    <button type="submit" className="inline-flex items-center justify-center gap-3 bg-[#0B162C] px-7 py-4 text-[11px] font-semibold text-white transition hover:bg-[#132240]">Review application <ArrowRight size={15} /></button>
                  </div>
                </form>
              ) : (
                <div className="space-y-6">
                  <section className="border border-[#E5DED2] bg-white p-5 sm:p-8">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div><p className="text-[10px] font-semibold uppercase tracking-[1.8px] text-[#94702B]">Final review</p><h2 className="mt-3 text-[23px] font-semibold text-[#0B162C]" style={{ fontFamily: "Sora, sans-serif" }}>Review before submission</h2><p className="mt-2 text-[11px] leading-5 text-[#697386]">Review the details below. Business financial values are taken from your saved profile and are not re-entered with the application.</p></div>
                      <button onClick={handleEdit} className="inline-flex items-center gap-2 border border-[#DCD4C7] px-4 py-2 text-[10px] font-semibold text-[#0B162C] hover:bg-[#F4EFE6]">Edit details</button>
                    </div>
                    {application && selectedProduct && (
                      <div className="mt-7 grid gap-5 border-t border-[#E5DED2] pt-5 sm:grid-cols-2">
                        <div><p className="text-[9px] text-[#697386]">Product</p><p className="mt-1 text-[12px] font-semibold">{selectedProduct.name}</p></div>
                        <div><p className="text-[9px] text-[#697386]">Product ID</p><p className="mt-1 text-[12px] font-semibold">{application.productId}</p></div>
                        <div><p className="text-[9px] text-[#697386]">Requested amount</p><p className="mt-1 text-[18px] font-semibold">{formatINR(application.requestedAmount)}</p></div>
                        <div><p className="text-[9px] text-[#697386]">Tenure</p><p className="mt-1 text-[12px] font-semibold">{application.tenureMonths} months</p></div>
                        <div className="sm:col-span-2"><p className="text-[9px] text-[#697386]">Purpose</p><p className="mt-1 text-[12px] leading-6">{application.purposeCategory}: {application.purposeDetails}</p></div>
                        <div><p className="text-[9px] text-[#697386]">CIBIL score</p><p className="mt-1 text-[12px] font-semibold">{application.cibilScore ? `${application.cibilScore} · BORROWER_PROVIDED / UNVERIFIED` : "Not provided"}</p></div>
                        <div><p className="text-[9px] text-[#697386]">Profile cash flow (backend-derived)</p><p className="mt-1 text-[12px] font-semibold">{formatINR(cashFlow)}</p></div>
                      </div>
                    )}
                  </section>

                  <section className="border border-[#E5DED2] bg-white p-5 sm:p-6">
                    <label className="flex cursor-pointer items-start gap-3">
                      <input type="checkbox" checked={confirmed} onChange={(event) => setConfirmed(event.target.checked)} className="mt-1 h-4 w-4 accent-[#0B162C]" />
                      <span className="text-[11px] leading-6 text-[#697386]">I confirm that the information in this loan application is accurate to the best of my knowledge. I understand that my application will be saved for tracking and lender review. Any risk estimate is advisory; the lender makes the final decision.</span>
                    </label>
                    {submitError && <div role="alert" className="mt-4 border border-[#E8C9C3] bg-[#FFF5F2] p-3 text-[11px] leading-5 text-[#9F3028]">{submitError}</div>}
                    <div className="mt-5 flex flex-col-reverse justify-between gap-3 border-t border-[#E5DED2] pt-5 sm:flex-row sm:items-center">
                      <button onClick={handleEdit} className="inline-flex items-center justify-center gap-2 border border-[#DCD4C7] px-5 py-3 text-[11px] font-semibold text-[#697386] hover:bg-[#F4EFE6]"><ArrowLeft size={14} /> Back to details</button>
                      <button onClick={() => void handleSubmitApplication()} disabled={!confirmed || isSubmitting} className="inline-flex items-center justify-center gap-3 bg-[#0B162C] px-6 py-4 text-[11px] font-semibold text-white transition hover:bg-[#132240] disabled:cursor-not-allowed disabled:opacity-40">{isSubmitting ? <><LoaderCircle size={15} className="animate-spin" /> Submitting…</> : <>Submit loan application <ArrowRight size={15} /></>}</button>
                    </div>
                  </section>
                </div>
              )}
            </div>

            <aside className="space-y-5 xl:sticky xl:top-8">
              <div className="border border-[#E5DED2] bg-white p-5">
                <p className="text-[10px] font-semibold uppercase tracking-[1.6px] text-[#94702B]">Application snapshot</p>
                <h3 className="mt-2 text-[17px] font-semibold text-[#0B162C]" style={{ fontFamily: "Sora, sans-serif" }}>Your funding plan</h3>
                <div className="mt-6"><p className="text-[9px] text-[#697386]">Requested amount</p><p className="mt-2 text-[27px] font-semibold text-[#0B162C]" style={{ fontFamily: "Sora, sans-serif" }}>{formatINR(amount)}</p></div>
                <div className="mt-5 border-t border-[#E5DED2] pt-4"><div className="flex justify-between text-[10px]"><span className="text-[#697386]">Product</span><span className="font-semibold text-[#0B162C]">{selectedProduct?.name ?? "Not selected"}</span></div><div className="mt-3 flex justify-between text-[10px]"><span className="text-[#697386]">Tenure</span><span className="font-semibold text-[#0B162C]">{tenure || "—"} months</span></div></div>
                <div className="mt-5 border-t border-[#E5DED2] pt-4"><div className="flex items-center gap-2 text-[#1B6B4A]"><ShieldCheck size={16} /><span className="text-[10px] font-semibold">Automatic assessment</span></div><p className="mt-2 text-[9px] leading-5 text-[#697386]">An assessment summary is attached where available. The result is advisory and the lender makes the final decision.</p></div>
              </div>
              <div className="border border-[#D9D0BE] bg-[#F4EFE6] p-5"><div className="flex items-center gap-2"><Wallet size={17} className="text-[#94702B]" /><p className="text-[10px] font-semibold uppercase tracking-wider text-[#94702B]">Progressive lending</p></div><h3 className="mt-3 text-[17px] font-semibold leading-snug text-[#0B162C]" style={{ fontFamily: "Sora, sans-serif" }}>Funding in meaningful stages.</h3><p className="mt-2 text-[10px] leading-5 text-[#697386]">A lender may structure an approved loan into initial and conditional tranches. Approval is not disbursement; any later release needs eligibility confirmation and lender authorisation.</p></div>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}
