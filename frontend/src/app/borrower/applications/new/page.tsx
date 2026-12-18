
"use client";

import { useState } from "react";
import Link from "next/link";
import {
  useForm,
  type SubmitHandler,
} from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  CheckCircle2,
  ChevronDown,
  CircleAlert,
  Clock3,
  FileText,
  IndianRupee,
  Landmark,
  LockKeyhole,
  ShieldCheck,
  Wallet,
  BriefcaseBusiness,
  CalendarDays,
  Info,
  Pencil,
  Building2,
  ClipboardCheck,
  BadgeCheck,
} from "lucide-react";

const applicationSchema = z.object({
  businessName: z.string().trim().min(2, "Enter your business name."),
  businessType: z.string().min(1, "Select your business type."),
  yearsOperating: z.string().min(1, "Select how long your business has operated."),
  loanPurpose: z.string().min(1, "Select a loan purpose."),
  purposeDetails: z
    .string()
    .trim()
    .min(10, "Please provide at least 10 characters.")
    .max(300, "Keep your explanation within 300 characters."),
  requestedAmount: z
    .number({ error: "Enter a valid loan amount." })
    .min(10000, "The minimum requested amount is ₹10,000.")
    .max(1000000, "The maximum demo application amount is ₹10,00,000."),
  tenure: z.string().min(1, "Select a repayment tenure."),
  monthlyIncome: z
    .number({ error: "Enter your monthly income." })
    .min(1, "Monthly income must be greater than zero."),
  monthlyObligations: z
    .number({ error: "Enter your existing monthly obligations." })
    .min(0, "Obligations cannot be negative."),
});

type ApplicationValues = z.infer<typeof applicationSchema>;

const formatINR = (amount: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);

const inputClass =
  "mt-2 w-full border border-[#DCD4C7] bg-white px-4 py-3 text-[12px] text-[#0B162C] outline-none transition placeholder:text-[#A1A6AF] focus:border-[#C59B43] focus:ring-2 focus:ring-[#C59B43]/10";

const labelClass =
  "text-[11px] font-semibold text-[#0B162C]";

function FieldError({ children }: { children?: string }) {
  if (!children) return null;

  return (
    <p className="mt-2 flex items-center gap-1.5 text-[10px] text-[#B54736]">
      <CircleAlert size={12} />
      {children}
    </p>
  );
}

function SectionHeading({
  number,
  title,
  description,
}: {
  number: string;
  title: string;
  description: string;
}) {
  return (
    <div className="mb-6 flex items-start gap-4">
      <div className="grid h-9 w-9 shrink-0 place-items-center border border-[#E5DED2] bg-[#F4EFE6] text-[11px] font-semibold text-[#94702B]">
        {number}
      </div>
      <div>
        <h2
          className="text-[17px] font-semibold text-[#0B162C]"
          style={{ fontFamily: "Sora, sans-serif" }}
        >
          {title}
        </h2>
        <p className="mt-1 text-[11px] leading-5 text-[#697386]">
          {description}
        </p>
      </div>
    </div>
  );
}

export default function NewLoanApplicationPage() {
  const [step, setStep] = useState<"details" | "review" | "preview">(
    "details"
  );
  const [agreed, setAgreed] = useState(false);
  const [application, setApplication] =
    useState<ApplicationValues | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<ApplicationValues>({
    resolver: zodResolver(applicationSchema),
    mode: "onTouched",
    defaultValues: {
      businessName: "",
      businessType: "",
      yearsOperating: "",
      loanPurpose: "",
      purposeDetails: "",
      requestedAmount: 100000,
      tenure: "6",
      monthlyIncome: 40000,
      monthlyObligations: 20000,
    },
  });

  const amount = watch("requestedAmount");
  const income = watch("monthlyIncome");
  const obligations = watch("monthlyObligations");

  const remaining =
    Number(income || 0) - Number(obligations || 0);

  const onValid: SubmitHandler<ApplicationValues> = (values) => {
    setApplication(values);
    setStep("review");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDemoPreview = () => {
    if (!agreed || !application) return;
    setStep("preview");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleEdit = () => {
    setStep("details");
    setAgreed(false);
  };

  return (
    <main
      className="min-h-screen bg-[#FCF9F4] text-[#0B162C]"
      style={{ fontFamily: "DM Sans, sans-serif" }}
    >
      {/* Page header */}
      <header className="border-b border-[#E5DED2] bg-[#FCF9F4]">
        <div className="mx-auto flex max-w-[1450px] items-center justify-between px-5 py-5 sm:px-8 lg:px-10">
          <Link
            href="/borrower"
            className="inline-flex items-center gap-2 text-[11px] font-semibold text-[#697386] transition hover:text-[#0B162C]"
          >
            <ArrowLeft size={15} />
            Back to dashboard
          </Link>

          <div className="flex items-center gap-2">
            <div className="grid h-8 w-8 place-items-center bg-[#0B162C] text-[#E8D5A7]">
              <Landmark size={17} />
            </div>
            <span
              className="text-[17px] font-bold tracking-tight text-[#0B162C]"
              style={{ fontFamily: "Sora, sans-serif" }}
            >
              Udyam<span className="text-[#C59B43]">Flow</span>
            </span>
          </div>

          <div className="hidden items-center gap-2 text-[10px] text-[#697386] sm:flex">
            <LockKeyhole size={13} />
            Secure application
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-[1450px] px-5 py-8 sm:px-8 lg:px-10 lg:py-10">
        {/* Intro */}
        <div className="mb-8 max-w-[760px]">
          <p className="text-[10px] font-semibold uppercase tracking-[2px] text-[#94702B]">
            Borrower workspace / New application
          </p>

          <h1
            className="mt-4 text-[34px] font-semibold leading-tight tracking-[-1.5px] text-[#0B162C] sm:text-[46px]"
            style={{ fontFamily: "Sora, sans-serif" }}
          >
            Give your business
            <br />
            <span className="text-[#C59B43]">room to grow.</span>
          </h1>

          <p className="mt-4 max-w-[600px] text-[13px] leading-7 text-[#697386]">
            Tell us about your business and funding requirements. Your
            information helps lenders understand your financial needs
            and review your application.
          </p>
        </div>

        {/* Progress */}
        <div className="mb-8 flex max-w-[660px] items-center">
          {[
            { id: "details", label: "Application details" },
            { id: "review", label: "Review information" },
            { id: "preview", label: "Demo preview" },
          ].map((item, index) => {
            const active =
              step === item.id ||
              (step === "review" && index === 0) ||
              (step === "preview" && index < 3);

            const completed =
              (step === "review" && index === 0) ||
              (step === "preview" && index < 2);

            return (
              <div
                key={item.id}
                className="flex flex-1 items-center last:flex-none"
              >
                <div className="flex items-center gap-2">
                  <div
                    className={`grid h-8 w-8 shrink-0 place-items-center border text-[10px] font-semibold ${
                      completed
                        ? "border-[#1B6B4A] bg-[#1B6B4A] text-white"
                        : active
                          ? "border-[#C59B43] bg-[#F4EFE6] text-[#94702B]"
                          : "border-[#DCD4C7] bg-white text-[#9A9FA8]"
                    }`}
                  >
                    {completed ? <Check size={14} /> : index + 1}
                  </div>
                  <span
                    className={`hidden text-[10px] font-semibold sm:block ${
                      active ? "text-[#0B162C]" : "text-[#9A9FA8]"
                    }`}
                  >
                    {item.label}
                  </span>
                </div>

                {index !== 2 && (
                  <div className="mx-3 h-px flex-1 bg-[#DCD4C7]" />
                )}
              </div>
            );
          })}
        </div>

        {step === "preview" ? (
          <div className="mx-auto max-w-[760px] border border-[#E5DED2] bg-white p-7 text-center sm:p-12">
            <div className="mx-auto grid h-16 w-16 place-items-center border border-[#D9E7DD] bg-[#F4F8F4] text-[#1B6B4A]">
              <ClipboardCheck size={30} strokeWidth={1.5} />
            </div>

            <p className="mt-6 text-[10px] font-semibold uppercase tracking-[2px] text-[#94702B]">
              Application preview prepared
            </p>

            <h2
              className="mt-3 text-[27px] font-semibold text-[#0B162C]"
              style={{ fontFamily: "Sora, sans-serif" }}
            >
              Your details are ready.
            </h2>

            <p className="mx-auto mt-3 max-w-[470px] text-[12px] leading-6 text-[#697386]">
              Your application information has been reviewed locally
              for this demonstration. It has not been submitted to a
              lender or saved to the backend.
            </p>

            <div className="mt-8 border border-[#E5DED2] bg-[#FCF9F4] p-5 text-left">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#94702B]">
                Application summary
              </p>

              <div className="mt-5 space-y-4">
                <div className="flex justify-between gap-4 text-[11px]">
                  <span className="text-[#697386]">Business</span>
                  <span className="text-right font-semibold text-[#0B162C]">
                    {application?.businessName}
                  </span>
                </div>
                <div className="flex justify-between gap-4 text-[11px]">
                  <span className="text-[#697386]">Requested amount</span>
                  <span className="font-semibold text-[#0B162C]">
                    {formatINR(application?.requestedAmount ?? 0)}
                  </span>
                </div>
                <div className="flex justify-between gap-4 text-[11px]">
                  <span className="text-[#697386]">Tenure</span>
                  <span className="font-semibold text-[#0B162C]">
                    {application?.tenure} months
                  </span>
                </div>
                <div className="flex justify-between gap-4 text-[11px]">
                  <span className="text-[#697386]">Monthly income</span>
                  <span className="font-semibold text-[#0B162C]">
                    {formatINR(application?.monthlyIncome ?? 0)}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
              <button
                onClick={handleEdit}
                className="inline-flex items-center justify-center gap-2 border border-[#DCD4C7] px-6 py-3 text-[11px] font-semibold text-[#0B162C] transition hover:bg-[#F4EFE6]"
              >
                <Pencil size={14} />
                Edit application
              </button>
              <Link
                href="/borrower"
                className="inline-flex items-center justify-center gap-2 bg-[#0B162C] px-6 py-3 text-[11px] font-semibold text-white transition hover:bg-[#132240]"
              >
                Return to dashboard <ArrowRight size={14} />
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_350px]">
            {/* Form */}
            <div className="min-w-0">
              {step === "details" ? (
                <form
                  onSubmit={handleSubmit(onValid)}
                  className="space-y-6"
                  noValidate
                >
                  {/* Business details */}
                  <section className="border border-[#E5DED2] bg-white p-5 sm:p-8">
                    <SectionHeading
                      number="01"
                      title="Business information"
                      description="Start with a few details about the business seeking funding."
                    />

                    <div className="grid gap-5 sm:grid-cols-2">
                      <div className="sm:col-span-2">
                        <label className={labelClass}>
                          Business or enterprise name
                        </label>
                        <input
                          {...register("businessName")}
                          placeholder="e.g. Sri Lakshmi Textiles"
                          className={inputClass}
                        />
                        <FieldError>
                          {errors.businessName?.message}
                        </FieldError>
                      </div>

                      <div>
                        <label className={labelClass}>Business type</label>
                        <div className="relative">
                          <select
                            {...register("businessType")}
                            className={`${inputClass} appearance-none pr-10`}
                          >
                            <option value="">Select business type</option>
                            <option value="Sole proprietorship">
                              Sole proprietorship
                            </option>
                            <option value="Partnership">Partnership</option>
                            <option value="Private limited">
                              Private limited
                            </option>
                            <option value="LLP">Limited liability partnership</option>
                            <option value="Other">Other</option>
                          </select>
                          <ChevronDown
                            size={15}
                            className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[#697386]"
                          />
                        </div>
                        <FieldError>
                          {errors.businessType?.message}
                        </FieldError>
                      </div>

                      <div>
                        <label className={labelClass}>
                          Business operating history
                        </label>
                        <div className="relative">
                          <select
                            {...register("yearsOperating")}
                            className={`${inputClass} appearance-none pr-10`}
                          >
                            <option value="">Select duration</option>
                            <option value="Less than 1 year">
                              Less than 1 year
                            </option>
                            <option value="1–2 years">1–2 years</option>
                            <option value="3–5 years">3–5 years</option>
                            <option value="More than 5 years">
                              More than 5 years
                            </option>
                          </select>
                          <ChevronDown
                            size={15}
                            className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[#697386]"
                          />
                        </div>
                        <FieldError>
                          {errors.yearsOperating?.message}
                        </FieldError>
                      </div>
                    </div>
                  </section>

                  {/* Loan details */}
                  <section className="border border-[#E5DED2] bg-white p-5 sm:p-8">
                    <SectionHeading
                      number="02"
                      title="Funding requirements"
                      description="Tell us how much funding your business needs and how it will be used."
                    />

                    <div className="grid gap-5 sm:grid-cols-2">
                      <div>
                        <label className={labelClass}>
                          Requested loan amount
                        </label>
                        <div className="relative">
                          <IndianRupee
                            size={15}
                            className="absolute left-4 top-1/2 -translate-y-1/2 text-[#94702B]"
                          />
                          <input
                            type="number"
                            min="10000"
                            max="1000000"
                            step="1000"
                            {...register("requestedAmount", {
                              valueAsNumber: true,
                            })}
                            className={`${inputClass} pl-10`}
                          />
                        </div>
                        <p className="mt-2 text-[9px] text-[#697386]">
                          Demo application range: ₹10,000–₹10,00,000.
                        </p>
                        <FieldError>
                          {errors.requestedAmount?.message}
                        </FieldError>
                      </div>

                      <div>
                        <label className={labelClass}>
                          Preferred loan tenure
                        </label>
                        <div className="relative">
                          <select
                            {...register("tenure")}
                            className={`${inputClass} appearance-none pr-10`}
                          >
                            <option value="">Select tenure</option>
                            <option value="3">3 months</option>
                            <option value="6">6 months</option>
                            <option value="9">9 months</option>
                            <option value="12">12 months</option>
                            <option value="18">18 months</option>
                            <option value="24">24 months</option>
                          </select>
                          <ChevronDown
                            size={15}
                            className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[#697386]"
                          />
                        </div>
                        <FieldError>{errors.tenure?.message}</FieldError>
                      </div>

                      <div className="sm:col-span-2">
                        <label className={labelClass}>Purpose of loan</label>
                        <div className="relative">
                          <select
                            {...register("loanPurpose")}
                            className={`${inputClass} appearance-none pr-10`}
                          >
                            <option value="">Choose funding purpose</option>
                            <option value="Working capital">
                              Working capital
                            </option>
                            <option value="Equipment purchase">
                              Equipment purchase
                            </option>
                            <option value="Inventory expansion">
                              Inventory expansion
                            </option>
                            <option value="Business expansion">
                              Business expansion
                            </option>
                            <option value="Infrastructure">
                              Infrastructure improvement
                            </option>
                            <option value="Other">Other</option>
                          </select>
                          <ChevronDown
                            size={15}
                            className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[#697386]"
                          />
                        </div>
                        <FieldError>
                          {errors.loanPurpose?.message}
                        </FieldError>
                      </div>

                      <div className="sm:col-span-2">
                        <label className={labelClass}>
                          Explain how you plan to use the funds
                        </label>
                        <textarea
                          {...register("purposeDetails")}
                          rows={4}
                          maxLength={300}
                          placeholder="Describe your business requirement and how this funding will support its growth..."
                          className={`${inputClass} resize-y`}
                        />
                        <div className="mt-2 flex items-start justify-between gap-3">
                          <FieldError>
                            {errors.purposeDetails?.message}
                          </FieldError>
                          <span className="shrink-0 text-[9px] text-[#9A9FA8]">
                            Maximum 300 characters
                          </span>
                        </div>
                      </div>
                    </div>
                  </section>

                  {/* Financial details */}
                  <section className="border border-[#E5DED2] bg-white p-5 sm:p-8">
                    <SectionHeading
                      number="03"
                      title="Monthly financial information"
                      description="Provide your current monthly income and existing financial obligations."
                    />

                    <div className="grid gap-5 sm:grid-cols-2">
                      <div>
                        <label className={labelClass}>
                          Monthly business income
                        </label>
                        <div className="relative">
                          <IndianRupee
                            size={15}
                            className="absolute left-4 top-1/2 -translate-y-1/2 text-[#94702B]"
                          />
                          <input
                            type="number"
                            min="1"
                            {...register("monthlyIncome", {
                              valueAsNumber: true,
                            })}
                            className={`${inputClass} pl-10`}
                            placeholder="40000"
                          />
                        </div>
                        <FieldError>
                          {errors.monthlyIncome?.message}
                        </FieldError>
                      </div>

                      <div>
                        <label className={labelClass}>
                          Existing monthly obligations
                        </label>
                        <div className="relative">
                          <IndianRupee
                            size={15}
                            className="absolute left-4 top-1/2 -translate-y-1/2 text-[#94702B]"
                          />
                          <input
                            type="number"
                            min="0"
                            {...register("monthlyObligations", {
                              valueAsNumber: true,
                            })}
                            className={`${inputClass} pl-10`}
                            placeholder="20000"
                          />
                        </div>
                        <FieldError>
                          {errors.monthlyObligations?.message}
                        </FieldError>
                      </div>
                    </div>

                    <div className="mt-6 border border-[#E5DED2] bg-[#FCF9F4] p-5">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#697386]">
                            Income after existing obligations
                          </p>
                          <p
                            className={`mt-2 text-[24px] font-semibold ${
                              remaining < 0
                                ? "text-[#B54736]"
                                : "text-[#1B6B4A]"
                            }`}
                            style={{ fontFamily: "Sora, sans-serif" }}
                          >
                            {formatINR(remaining)}
                          </p>
                        </div>
                        <Wallet
                          size={22}
                          strokeWidth={1.5}
                          className="text-[#94702B]"
                        />
                      </div>
                      <p className="mt-3 text-[9px] leading-5 text-[#697386]">
                        This is a simple difference between the two values
                        entered. It is not an affordability assessment or
                        an AI credit decision.
                      </p>
                    </div>
                  </section>

                  {/* Form actions */}
                  <div className="flex flex-col-reverse justify-between gap-3 sm:flex-row sm:items-center">
                    <Link
                      href="/borrower"
                      className="inline-flex items-center justify-center gap-2 border border-[#DCD4C7] px-5 py-3 text-[11px] font-semibold text-[#697386] transition hover:bg-[#F4EFE6]"
                    >
                      <ArrowLeft size={14} />
                      Cancel
                    </Link>

                    <button
                      type="submit"
                      className="inline-flex items-center justify-center gap-3 bg-[#0B162C] px-7 py-4 text-[11px] font-semibold text-white transition hover:bg-[#132240]"
                    >
                      Review application
                      <ArrowRight size={15} />
                    </button>
                  </div>
                </form>
              ) : (
                /* Review step */
                <div className="space-y-6">
                  <section className="border border-[#E5DED2] bg-white p-5 sm:p-8">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-[1.8px] text-[#94702B]">
                          Final review
                        </p>
                        <h2
                          className="mt-3 text-[23px] font-semibold text-[#0B162C]"
                          style={{ fontFamily: "Sora, sans-serif" }}
                        >
                          Check your information.
                        </h2>
                        <p className="mt-2 text-[11px] leading-5 text-[#697386]">
                          Review the details before preparing your
                          demonstration preview.
                        </p>
                      </div>
                      <button
                        onClick={handleEdit}
                        className="inline-flex items-center gap-2 border border-[#DCD4C7] px-4 py-2 text-[10px] font-semibold text-[#0B162C] hover:bg-[#F4EFE6]"
                      >
                        <Pencil size={13} /> Edit details
                      </button>
                    </div>

                    {application && (
                      <div className="mt-8 space-y-6">
                        <div>
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#94702B]">
                            Business information
                          </p>
                          <div className="mt-4 grid gap-4 border-t border-[#E5DED2] pt-4 sm:grid-cols-2">
                            {[
                              ["Business name", application.businessName],
                              ["Business type", application.businessType],
                              ["Operating history", application.yearsOperating],
                              ["Loan purpose", application.loanPurpose],
                            ].map(([label, value]) => (
                              <div key={label}>
                                <p className="text-[9px] text-[#697386]">
                                  {label}
                                </p>
                                <p className="mt-1 text-[12px] font-semibold text-[#0B162C]">
                                  {value}
                                </p>
                              </div>
                            ))}
                          </div>
                        </div>

                        <div>
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#94702B]">
                            Funding requirements
                          </p>
                          <div className="mt-4 grid gap-4 border-t border-[#E5DED2] pt-4 sm:grid-cols-2">
                            <div>
                              <p className="text-[9px] text-[#697386]">
                                Requested amount
                              </p>
                              <p className="mt-1 text-[18px] font-semibold text-[#0B162C]">
                                {formatINR(application.requestedAmount)}
                              </p>
                            </div>
                            <div>
                              <p className="text-[9px] text-[#697386]">
                                Preferred tenure
                              </p>
                              <p className="mt-1 text-[12px] font-semibold text-[#0B162C]">
                                {application.tenure} months
                              </p>
                            </div>
                            <div className="sm:col-span-2">
                              <p className="text-[9px] text-[#697386]">
                                Funding explanation
                              </p>
                              <p className="mt-1 text-[11px] leading-6 text-[#0B162C]">
                                {application.purposeDetails}
                              </p>
                            </div>
                          </div>
                        </div>

                        <div>
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#94702B]">
                            Financial information
                          </p>
                          <div className="mt-4 grid gap-4 border-t border-[#E5DED2] pt-4 sm:grid-cols-2">
                            <div>
                              <p className="text-[9px] text-[#697386]">
                                Monthly income
                              </p>
                              <p className="mt-1 text-[14px] font-semibold text-[#0B162C]">
                                {formatINR(application.monthlyIncome)}
                              </p>
                            </div>
                            <div>
                              <p className="text-[9px] text-[#697386]">
                                Existing obligations
                              </p>
                              <p className="mt-1 text-[14px] font-semibold text-[#0B162C]">
                                {formatINR(application.monthlyObligations)}
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </section>

                  <section className="border border-[#E5DED2] bg-white p-5 sm:p-6">
                    <label className="flex cursor-pointer items-start gap-3">
                      <input
                        type="checkbox"
                        checked={agreed}
                        onChange={(event) => setAgreed(event.target.checked)}
                        className="mt-1 h-4 w-4 accent-[#0B162C]"
                      />
                      <span className="text-[11px] leading-6 text-[#697386]">
                        I confirm that the information entered above is
                        accurate to the best of my knowledge. I understand
                        that this is a demonstration preview and that no
                        actual loan application will be submitted.
                      </span>
                    </label>

                    <div className="mt-5 flex flex-col-reverse justify-between gap-3 border-t border-[#E5DED2] pt-5 sm:flex-row sm:items-center">
                      <button
                        onClick={handleEdit}
                        className="inline-flex items-center justify-center gap-2 border border-[#DCD4C7] px-5 py-3 text-[11px] font-semibold text-[#697386] hover:bg-[#F4EFE6]"
                      >
                        <ArrowLeft size={14} /> Back to details
                      </button>
                      <button
                        onClick={handleDemoPreview}
                        disabled={!agreed}
                        className="inline-flex items-center justify-center gap-3 bg-[#0B162C] px-6 py-4 text-[11px] font-semibold text-white transition hover:bg-[#132240] disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        Prepare demo preview
                        <ArrowRight size={15} />
                      </button>
                    </div>
                  </section>
                </div>
              )}
            </div>

            {/* Right information column */}
            <aside className="space-y-5 xl:sticky xl:top-8">
              {/* Business image */}
              <div className="relative h-[235px] overflow-hidden bg-[#132240]">
                <img
                  src="https://images.unsplash.com/photo-1556761175-b413da4baf72?auto=format&fit=crop&w=1000&q=85"
                  alt="Small business owners discussing their business plans"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0B162C]/90 via-transparent to-transparent" />
                <div className="absolute bottom-5 left-5 right-5">
                  <p className="text-[9px] font-semibold uppercase tracking-[1.8px] text-[#E8D5A7]">
                    Built for business growth
                  </p>
                  <p
                    className="mt-2 text-[20px] font-semibold leading-tight text-white"
                    style={{ fontFamily: "Sora, sans-serif" }}
                  >
                    Your ambition deserves a fair opportunity.
                  </p>
                </div>
              </div>

              {/* Loan summary */}
              <div className="border border-[#E5DED2] bg-white p-5">
                <p className="text-[10px] font-semibold uppercase tracking-[1.6px] text-[#94702B]">
                  Application snapshot
                </p>
                <h3
                  className="mt-2 text-[17px] font-semibold text-[#0B162C]"
                  style={{ fontFamily: "Sora, sans-serif" }}
                >
                  Your funding plan
                </h3>

                <div className="mt-6">
                  <p className="text-[9px] text-[#697386]">
                    Requested amount
                  </p>
                  <p
                    className="mt-2 text-[27px] font-semibold text-[#0B162C]"
                    style={{ fontFamily: "Sora, sans-serif" }}
                  >
                    {formatINR(Number(amount) || 0)}
                  </p>
                </div>

                <div className="mt-5 border-t border-[#E5DED2] pt-4">
                  <div className="flex justify-between text-[10px]">
                    <span className="text-[#697386]">Monthly income</span>
                    <span className="font-semibold text-[#0B162C]">
                      {formatINR(Number(income) || 0)}
                    </span>
                  </div>
                  <div className="mt-3 flex justify-between text-[10px]">
                    <span className="text-[#697386]">Existing obligations</span>
                    <span className="font-semibold text-[#0B162C]">
                      {formatINR(Number(obligations) || 0)}
                    </span>
                  </div>
                </div>

                <div className="mt-5 border-t border-[#E5DED2] pt-4">
                  <div className="flex items-center gap-2 text-[#1B6B4A]">
                    <ShieldCheck size={16} />
                    <span className="text-[10px] font-semibold">
                      Transparent assessment
                    </span>
                  </div>
                  <p className="mt-2 text-[9px] leading-5 text-[#697386]">
                    AI may provide explainable risk indicators after
                    assessment. The lender makes the actual lending decision.
                  </p>
                </div>
              </div>

              {/* Progressive lending explainer */}
              <div className="border border-[#D9D0BE] bg-[#F4EFE6] p-5">
                <div className="flex items-center gap-2">
                  <Landmark size={17} className="text-[#94702B]" />
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#94702B]">
                    Progressive lending
                  </p>
                </div>
                <h3
                  className="mt-3 text-[17px] font-semibold leading-snug text-[#0B162C]"
                  style={{ fontFamily: "Sora, sans-serif" }}
                >
                  Funding in meaningful stages.
                </h3>
                <p className="mt-2 text-[10px] leading-5 text-[#697386]">
                  Depending on the lender's decision, a loan may be
                  structured into an initial tranche and a conditional
                  tranche.
                </p>

                <div className="mt-5 border border-[#DCD4C7] bg-white p-4">
                  <div className="flex justify-between text-[9px] text-[#697386]">
                    <span>Illustrative structure</span>
                    <span>Example only</span>
                  </div>
                  <div className="mt-3 flex h-2 overflow-hidden">
                    <div className="w-1/2 bg-[#0B162C]" />
                    <div className="w-1/2 bg-[#C59B43]" />
                  </div>
                  <div className="mt-3 flex justify-between text-[9px]">
                    <span className="text-[#0B162C]">Initial tranche</span>
                    <span className="text-[#94702B]">Conditional tranche</span>
                  </div>
                </div>

                <p className="mt-4 text-[9px] leading-5 text-[#697386]">
                  Subsequent disbursements require backend eligibility
                  confirmation and lender authorisation. Milestone
                  completion alone does not release funds.
                </p>
              </div>

              {/* Security */}
              <div className="flex items-start gap-3 border border-[#E5DED2] bg-white p-4">
                <LockKeyhole
                  size={17}
                  className="mt-0.5 shrink-0 text-[#94702B]"
                />
                <div>
                  <p className="text-[10px] font-semibold text-[#0B162C]">
                    Your information matters.
                  </p>
                  <p className="mt-1 text-[9px] leading-5 text-[#697386]">
                    Application documents and private credentials should
                    be handled through secure backend services.
                  </p>
                </div>
              </div>
            </aside>
          </div>
        )}

        {/* Footer */}
        <footer className="mt-12 flex flex-col justify-between gap-3 border-t border-[#E5DED2] py-6 text-[9px] text-[#697386] sm:flex-row sm:items-center">
          <p className="font-semibold tracking-[1.5px] text-[#0B162C]">
            UDYAMFLOW · FINANCIAL TRUST NETWORK
          </p>
          <div className="flex items-center gap-2">
            <LockKeyhole size={12} />
            SECURE DEMONSTRATION EXPERIENCE
          </div>
        </footer>
      </div>
    </main>
  );
}
