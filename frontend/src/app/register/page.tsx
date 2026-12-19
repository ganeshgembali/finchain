"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Navbar from "../../components/Navbar";
import { useAuth } from "../../components/auth/AuthProvider";
import { getAuthErrorMessage, type BorrowerBusinessType, type RegistrationInput } from "../../lib/auth/client";
import {
  generateClientOtp,
  sendEmailOtp,
  sendSmsOtp,
  verifyClientOtp,
  isLocalOtpFallbackEnabled,
  type ClientOtpChallenge,
  type OtpProvider,
} from "../../lib/verification/client";
import { getDashboardPath } from "../../lib/auth/routes";
import { DEMO_AUTH_ENABLED } from "../../lib/auth/demo-auth";
import {
  verifyPanWithStampMitra,
  verifyGstinWithStampMitra,
  verifyBankAccountWithStampMitra,
  type StampMitraResult,
} from "../../lib/verification/stampmitra-client";
import {
  Store,
  Landmark,
  Eye,
  EyeOff,
  ArrowRight,
  LockKeyhole,
  ShieldCheck,
  CheckCircle2,
  UserRound,
  Mail,
  Phone,
  CalendarDays,
  Fingerprint,
  Building2,
  MapPin,
  Send,
  BadgeCheck,
  Info,
} from "lucide-react";

const roles = [
  {
    id: "BORROWER",
    title: "Borrower",
    description: "Apply for financing and manage repayments.",
    detail: "For business owners seeking financial support.",
    icon: Store,
  },
  {
    id: "LENDER",
    title: "Lender",
    description: "Review applications and manage lending decisions.",
    detail: "For lending institutions and authorised partners.",
    icon: Landmark,
  },
] as const;

type UserRole = (typeof roles)[number]["id"];
type OtpChannel = "EMAIL" | "SMS";
type OtpChallenge = ClientOtpChallenge | null;
type ProviderCheckStatus = "VERIFIED" | "FAILED" | "REQUIRES_REVIEW";
type ProviderCheck = {
  status: ProviderCheckStatus;
  message: string;
  referenceId?: string;
  data: StampMitraResult;
};

function responseText(data: StampMitraResult, key: string): string {
  const value = data[key];
  return typeof value === "string" || typeof value === "number" ? String(value) : "";
}

function ProviderCheckFeedback({ result }: { result: ProviderCheck | null }) {
  if (!result) return null;
  const tone = result.status === "VERIFIED"
    ? "border-[#B9D9C6] bg-[#F0F8F2] text-[#206542]"
    : result.status === "FAILED"
      ? "border-[#F0C5C1] bg-[#FFF4F2] text-[#A12B22]"
      : "border-[#E9D9B3] bg-[#FFF9EA] text-[#795B1B]";
  return (
    <div role="status" aria-live="polite" className={`mt-2 rounded-sm border p-3 text-[10px] leading-5 ${tone}`}>
      <div className="font-bold">{result.status === "VERIFIED" ? "Sandbox verification passed" : result.status === "FAILED" ? "Sandbox verification failed" : "Manual review required"}</div>
      <p>{result.message}</p>
      {result.referenceId && <p className="mt-1 font-semibold">Reference: {result.referenceId}</p>}
      <p className="mt-1 text-[9px] opacity-80">StampMitra sandbox uses synthetic sample data. This is not a live government or bank lookup.</p>
    </div>
  );
}

const inputClass = "mt-2 h-11 w-full rounded-none border border-[#D8D3C9] bg-white px-3 text-[13px] text-[#172235] outline-none transition-colors placeholder:text-[#9AA1AA] hover:border-[#AFA795] focus:border-[#8A6B32] focus:ring-1 focus:ring-[#8A6B32]/25 autofill:shadow-[inset_0_0_0_1000px_white] autofill:[-webkit-text-fill-color:#172235]";
const labelClass = "block text-[11px] font-semibold text-[#26344B]";

function calculateAge(dateOfBirth: string): number {
  const birth = new Date(`${dateOfBirth}T00:00:00`);
  if (Number.isNaN(birth.getTime())) return -1;
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const month = today.getMonth() - birth.getMonth();
  if (month < 0 || (month === 0 && today.getDate() < birth.getDate())) age -= 1;
  return age;
}

function isValidPan(value: string): boolean {
  // PAN holder categories published by the Income Tax Department.
  // This validates structure only; it does not query the PAN database.
  return /^[A-Z]{3}[PCHFATBLJG][A-Z][0-9]{4}[A-Z]$/.test(value.trim().toUpperCase());
}

function isValidGstinFormat(value: string): boolean {
  const gstin = value.trim().toUpperCase();
  if (!/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(gstin)) return false;
  // StampMitra documents this reserved sandbox-only GSTIN as its not-found fixture.
  if (gstin === "09SNDBX9999F1Z5") return true;

  // GSTIN uses a base-36 Luhn-style check character over its first 14 chars.
  const alphabet = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  let factor = 2;
  let sum = 0;
  for (let index = 13; index >= 0; index -= 1) {
    const code = alphabet.indexOf(gstin[index]);
    if (code < 0) return false;
    const product = code * factor;
    sum += Math.floor(product / 36) + (product % 36);
    factor = factor === 2 ? 1 : 2;
  }
  const checkValue = (36 - (sum % 36)) % 36;
  return gstin[14] === alphabet[checkValue];
}

function OtpControl({
  channel,
  destination,
  challenge,
  code,
  verified,
  busy,
  feedback,
  onCodeChange,
  onSend,
  onVerify,
}: {
  channel: OtpChannel;
  destination: string;
  challenge: OtpChallenge;
  code: string;
  verified: boolean;
  busy: boolean;
  feedback: { type: "success" | "error" | "info"; message: string } | null;
  onCodeChange: (value: string) => void;
  onSend: () => void;
  onVerify: () => void;
}) {
  const channelName = channel === "EMAIL" ? "email" : "mobile";
  return (
    <div className="mt-3 border border-[#DED9CF] bg-[#F8F7F3] p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-[11px] font-semibold text-[#344057]">
          {verified ? <BadgeCheck size={15} className="text-[#287653]" /> : <ShieldCheck size={15} className="text-[#9A742F]" />}
          {verified ? `${channelName === "email" ? "Email" : "Mobile"} OTP matched` : `Verify ${channelName}`}
        </div>
        <button
          type="button"
          onClick={onSend}
          disabled={busy || !destination.trim() || verified}
          className="inline-flex items-center gap-1.5 text-[10px] font-bold text-[#8A682C] hover:text-[#0B162C] disabled:cursor-not-allowed disabled:opacity-45"
        >
          <Send size={12} /> {busy ? "Sending..." : challenge ? "Resend code" : "Send OTP"}
        </button>
      </div>
      {!verified && challenge && (
        <div className="mt-3 flex gap-2">
          <input
            type="text"
            value={code}
            onChange={(event) => onCodeChange(event.target.value.replace(/\D/g, "").slice(0, 6))}
            inputMode="numeric"
            pattern="[0-9]*"
            autoComplete="one-time-code"
            aria-label={`${channelName} one-time password, six digits`}
            placeholder="6-digit OTP"
            maxLength={6}
            className="h-10 min-w-0 flex-1 rounded-sm border border-[#DCD5C9] bg-white px-3 text-[12px] outline-none focus:border-[#9A742F]"
          />
          <button
            type="button"
            onClick={onVerify}
            disabled={busy || code.length !== 6}
            className="h-10 rounded-sm bg-[#0B162C] px-4 text-[10px] font-bold text-white hover:bg-[#1A2D4C] disabled:cursor-not-allowed disabled:opacity-50"
          >
            Verify
          </button>
        </div>
      )}
      {verified && <p className="mt-1 text-[10px] text-[#287653]">OTP matched in this browser for this registration.</p>}
      {!verified && !challenge && !feedback && <p className="mt-1 text-[10px] leading-4 text-[#8992A1]">An OTP will be sent to {destination || `your ${channelName}`}.</p>}
      {feedback && <p role="status" aria-live="polite" className={`mt-2 whitespace-pre-wrap text-[10px] leading-5 ${feedback.type === "success" ? "text-[#287653]" : feedback.type === "error" ? "text-[#B42318]" : "text-[#775B22]"}`}>{feedback.message}</p>}
    </div>
  );
}

export default function RegisterPage() {
  const [selectedRole, setSelectedRole] = useState<UserRole>("BORROWER");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [formMessage, setFormMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [otpBusy, setOtpBusy] = useState<"EMAIL" | "SMS" | null>(null);
  const [emailOtpFeedback, setEmailOtpFeedback] = useState<{ type: "success" | "error" | "info"; message: string } | null>(null);
  const [mobileOtpFeedback, setMobileOtpFeedback] = useState<{ type: "success" | "error" | "info"; message: string } | null>(null);
  const [emailOtpProvider, setEmailOtpProvider] = useState<OtpProvider>("LOCAL_DEMO");
  const [mobileOtpProvider, setMobileOtpProvider] = useState<OtpProvider>("LOCAL_DEMO");
  const [email, setEmail] = useState("");
  const [mobile, setMobile] = useState("");
  const [emailChallenge, setEmailChallenge] = useState<OtpChallenge>(null);
  const [mobileChallenge, setMobileChallenge] = useState<OtpChallenge>(null);
  const [emailOtp, setEmailOtp] = useState("");
  const [mobileOtp, setMobileOtp] = useState("");
  const [emailVerificationToken, setEmailVerificationToken] = useState("");
  const [mobileVerificationToken, setMobileVerificationToken] = useState("");
  const [emailVerified, setEmailVerified] = useState(false);
  const [mobileVerified, setMobileVerified] = useState(false);
  const [emailVerifiedAt, setEmailVerifiedAt] = useState("");
  const [mobileVerifiedAt, setMobileVerifiedAt] = useState("");
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [identityConsent, setIdentityConsent] = useState(false);
  const [gstin, setGstin] = useState("");
  const [pan, setPan] = useState("");
  const [fullName, setFullName] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [bankAccountNumber, setBankAccountNumber] = useState("");
  const [bankIfsc, setBankIfsc] = useState("");
  const [bankAccountName, setBankAccountName] = useState("");
  const [panCheck, setPanCheck] = useState<ProviderCheck | null>(null);
  const [gstinCheck, setGstinCheck] = useState<ProviderCheck | null>(null);
  const [bankCheck, setBankCheck] = useState<ProviderCheck | null>(null);
  const [verificationBusy, setVerificationBusy] = useState<"PAN" | "GSTIN" | "BANK" | null>(null);
  const router = useRouter();
  const { register } = useAuth();

  async function sendOtp(channel: OtpChannel) {
    if (otpBusy) return;
    const destination =
      channel === "EMAIL"
        ? email.trim().toLowerCase()
        : mobile.replace(/\D/g, "");
    const setFeedback = channel === "EMAIL" ? setEmailOtpFeedback : setMobileOtpFeedback;

    if (!destination) {
      setFeedback({ type: "error", message: `Enter your ${channel === "EMAIL" ? "email address" : "10-digit mobile number"} first.` });
      return;
    }
    if (channel === "EMAIL" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(destination)) {
      setFeedback({ type: "error", message: "Enter a valid email address before requesting an OTP." });
      return;
    }
    if (channel === "SMS" && !/^[6-9][0-9]{9}$/.test(destination)) {
      setFeedback({ type: "error", message: "Enter a valid 10-digit Indian mobile number before requesting an OTP." });
      return;
    }

    setFormMessage("");
    setFeedback({ type: "info", message: `Contacting ${channel === "EMAIL" ? "EmailJS" : "2Factor"}...` });
    if (channel === "EMAIL") {
      setEmailChallenge(null);
      setEmailVerified(false);
      setEmailVerificationToken("");
    } else {
      setMobileChallenge(null);
      setMobileVerified(false);
      setMobileVerificationToken("");
    }
    setOtpBusy(channel);

    const code = generateClientOtp();
    let provider: OtpProvider = channel === "EMAIL" ? "EMAILJS" : "TWOFACTOR";

    try {
      try {
        if (channel === "EMAIL") {
          await sendEmailOtp(destination, code);
        } else {
          await sendSmsOtp(destination, code);
        }
      } catch (providerError) {
        console.error(`[UdyamFlow] ${channel} OTP provider request failed:`, providerError);
        if (!isLocalOtpFallbackEnabled()) throw providerError;
        provider = "LOCAL_DEMO";
      }

      const challenge: ClientOtpChallenge = {
        id: `client-${channel.toLowerCase()}-${crypto.randomUUID()}`,
        destination,
        code,
        expiresAt: Date.now() + 5 * 60 * 1000,
        attempts: 0,
        provider,
      };

      if (channel === "EMAIL") {
        setEmailChallenge(challenge);
        setEmailVerificationToken("");
        setEmailVerified(false);
        setEmailVerifiedAt("");
        setEmailOtp("");
        setEmailOtpProvider(provider);
      } else {
        setMobileChallenge(challenge);
        setMobileVerificationToken("");
        setMobileVerified(false);
        setMobileVerifiedAt("");
        setMobileOtp("");
        setMobileOtpProvider(provider);
      }

      if (provider === "LOCAL_DEMO") {
        const message = `LIVE DELIVERY DID NOT SUCCEED. DEMO OTP: ${code}. No ${channel === "EMAIL" ? "email" : "SMS"} was sent. Enter this code to continue the local hackathon demo.`;
        setFeedback({ type: "error", message });
        console.warn(`[UdyamFlow DEMO] ${channel} OTP for ${destination}: ${code}. This code was not sent by a provider.`);
      } else {
        setFeedback({ type: "success", message: `${channel === "EMAIL" ? "Email" : "SMS"} OTP sent to ${destination}. It expires in 5 minutes.` });
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unable to send OTP. Check provider configuration.";
      setFeedback({ type: "error", message });
      setFormMessage(message);
    } finally {
      setOtpBusy(null);
    }
  }

  async function verifyOtp(channel: OtpChannel) {
    const challenge = channel === "EMAIL" ? emailChallenge : mobileChallenge;
    const code = channel === "EMAIL" ? emailOtp : mobileOtp;
    const currentDestination =
      channel === "EMAIL"
        ? email.trim().toLowerCase()
        : mobile.replace(/\D/g, "");
    const setFeedback = channel === "EMAIL" ? setEmailOtpFeedback : setMobileOtpFeedback;

    if (!challenge) {
      const message = "Request an OTP first.";
      setFeedback({ type: "error", message });
      setFormMessage(message);
      return;
    }
    if (challenge.destination !== currentDestination) {
      const message = "The destination changed. Request a new OTP.";
      setFeedback({ type: "error", message });
      setFormMessage(message);
      if (channel === "EMAIL") {
        setEmailVerified(false);
        setEmailVerificationToken("");
        setEmailChallenge(null);
      } else {
        setMobileVerified(false);
        setMobileVerificationToken("");
        setMobileChallenge(null);
      }
      return;
    }

    const result = verifyClientOtp(challenge, code);
    if (!result.ok) {
      const updated = { ...challenge, attempts: result.attempts };
      if (channel === "EMAIL") setEmailChallenge(updated);
      else setMobileChallenge(updated);
      const message = result.message || "OTP verification failed.";
      setFeedback({ type: "error", message });
      setFormMessage("");
      return;
    }

    const verifiedAt = new Date().toISOString();
    const demoOnly = challenge.provider === "LOCAL_DEMO";
    const successMessage = demoOnly
      ? "Demo OTP accepted locally. No external email/SMS delivery was confirmed."
      : `${channel === "EMAIL" ? "Email" : "Mobile"} OTP matched in this browser.`;
    if (channel === "EMAIL") {
      setEmailVerified(true);
      setEmailVerifiedAt(verifiedAt);
      setEmailVerificationToken("CLIENT_SIDE_DEMO_VERIFIED");
      setEmailChallenge(null);
      setEmailOtp("");
      setEmailOtpFeedback({ type: demoOnly ? "info" : "success", message: successMessage });
    } else {
      setMobileVerified(true);
      setMobileVerifiedAt(verifiedAt);
      setMobileVerificationToken("CLIENT_SIDE_DEMO_VERIFIED");
      setMobileChallenge(null);
      setMobileOtp("");
      setMobileOtpFeedback({ type: demoOnly ? "info" : "success", message: successMessage });
    }
    setFormMessage(successMessage);
  }

  async function verifyPan() {
    if (verificationBusy) return;
    const normalizedPan = pan.trim().toUpperCase();
    if (!isValidPan(normalizedPan)) {
      setPanCheck({ status: "FAILED", message: "Enter a correctly formatted PAN before verification.", data: {} });
      return;
    }
    if (!fullName.trim()) {
      setPanCheck({ status: "FAILED", message: "Enter the applicant's full legal name before PAN name matching.", data: {} });
      return;
    }
    setVerificationBusy("PAN");
    setPanCheck(null);
    try {
      const data = await verifyPanWithStampMitra(normalizedPan, fullName.trim());
      const valid = data.valid === true;
      const panStatus = responseText(data, "panStatus").toUpperCase();
      const match = responseText(data, "nameMatchResult").toUpperCase();
      const confirmedNameMatch = ["MATCH", "GOOD_MATCH", "EXACT_MATCH"].includes(match);
      const status: ProviderCheckStatus = !valid
        ? "FAILED"
        : panStatus !== "VALID"
          ? "REQUIRES_REVIEW"
          : confirmedNameMatch
            ? "VERIFIED"
            : "REQUIRES_REVIEW";
      const message = !valid
        ? responseText(data, "message") || "StampMitra sandbox returned an invalid PAN result."
        : panStatus !== "VALID"
          ? `PAN record was found, but its status is ${panStatus || "not provided"}. Manual review is required.`
          : confirmedNameMatch
            ? `PAN status: ${panStatus}. Registered name: ${responseText(data, "registeredName") || "Not returned"}. Name match: ${match}.`
            : `PAN exists in the sandbox response, but name matching was ${match || "not returned"}. Review the applicant details.`;
      setPanCheck({ status, message, referenceId: responseText(data, "referenceId") || undefined, data });
    } catch (error) {
      setPanCheck({ status: "FAILED", message: error instanceof Error ? error.message : "PAN sandbox verification failed.", data: {} });
    } finally {
      setVerificationBusy(null);
    }
  }

  async function verifyGstin() {
    if (verificationBusy) return;
    const normalizedGstin = gstin.trim().toUpperCase();
    if (!isValidGstinFormat(normalizedGstin)) {
      setGstinCheck({ status: "FAILED", message: "Enter a GSTIN with a valid structure and check digit.", data: {} });
      return;
    }
    setVerificationBusy("GSTIN");
    setGstinCheck(null);
    try {
      const data = await verifyGstinWithStampMitra(normalizedGstin, businessName.trim() || undefined);
      const valid = data.valid === true;
      const gstinStatus = responseText(data, "gstinStatus") || responseText(data, "registrationStatus");
      const normalizedStatus = gstinStatus.toUpperCase();
      const inactive = ["CANCELLED", "CANCELED", "SUSPENDED", "INACTIVE"].includes(normalizedStatus);
      const isActive = normalizedStatus === "ACTIVE";
      const status: ProviderCheckStatus = !valid || inactive
        ? "FAILED"
        : isActive
          ? "VERIFIED"
          : "REQUIRES_REVIEW";
      const message = !valid || inactive
        ? `GSTIN is not an active registration. Status: ${normalizedStatus || "Not valid"}.`
        : !isActive
          ? `GSTIN was found, but its registration status is ${normalizedStatus || "not provided"}. Manual review is required.`
          : `GSTIN is valid and active in the sandbox response. Legal name: ${responseText(data, "legalNameOfBusiness") || responseText(data, "legalName") || "Not returned"}.`;
      setGstinCheck({ status, message, referenceId: responseText(data, "referenceId") || undefined, data });
    } catch (error) {
      setGstinCheck({ status: "FAILED", message: error instanceof Error ? error.message : "GSTIN sandbox verification failed.", data: {} });
    } finally {
      setVerificationBusy(null);
    }
  }

  async function verifyBankAccount() {
    if (verificationBusy) return;
    const accountNumber = bankAccountNumber.replace(/\s/g, "");
    const ifsc = bankIfsc.trim().toUpperCase();
    if (!/^[0-9]{9,18}$/.test(accountNumber)) {
      setBankCheck({ status: "FAILED", message: "Bank account number must contain 9–18 digits.", data: {} });
      return;
    }
    if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifsc)) {
      setBankCheck({ status: "FAILED", message: "Enter a valid 11-character IFSC code.", data: {} });
      return;
    }
    const beneficiaryName = bankAccountName.trim() || fullName.trim();
    if (!beneficiaryName) {
      setBankCheck({ status: "FAILED", message: "Enter the account holder's legal name first.", data: {} });
      return;
    }
    setVerificationBusy("BANK");
    setBankCheck(null);
    try {
      const data = await verifyBankAccountWithStampMitra({
        accountNumber,
        ifsc,
        name: beneficiaryName,
        phone: mobile.replace(/\D/g, "") || undefined,
      });
      const valid = data.valid === true && responseText(data, "accountStatus") === "ACCOUNT_IS_VALID";
      const nameMatch = responseText(data, "nameMatchResult").toUpperCase();
      const status: ProviderCheckStatus = !valid
        ? "FAILED"
        : nameMatch === "GOOD_MATCH"
          ? "VERIFIED"
          : "REQUIRES_REVIEW";
      const message = !valid
        ? `Bank account was not verified. Status: ${responseText(data, "accountStatus") || "Invalid"}.`
        : nameMatch === "GOOD_MATCH"
          ? `Account valid at ${responseText(data, "bankName") || "the returned bank"}; beneficiary name match is GOOD_MATCH (${responseText(data, "nameMatchScore") || "score unavailable"}).`
          : `Account exists, but the name match is ${nameMatch || "unclear"}. Manual review is required before using this account.`;
      setBankCheck({ status, message, referenceId: responseText(data, "referenceId") || undefined, data });
    } catch (error) {
      setBankCheck({ status: "FAILED", message: error instanceof Error ? error.message : "Bank-account sandbox verification failed.", data: {} });
    } finally {
      setVerificationBusy(null);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    const formData = new FormData(event.currentTarget);
    const name = String(formData.get("fullName") ?? "").trim();
    const password = String(formData.get("password") ?? "");
    const confirmPassword = String(formData.get("confirmPassword") ?? "");
    const dateOfBirth = String(formData.get("dateOfBirth") ?? "");
    const normalizedPan = pan.trim().toUpperCase();
    const normalizedGstin = gstin.trim().toUpperCase();

    if (!name || name.length > 120) {
      setFormMessage("Enter your legal full name.");
      return;
    }
    const age = calculateAge(dateOfBirth);
    if (age < 18 || age > 100) {
      setFormMessage("Enter a valid date of birth. Account holders must be between 18 and 100 years old.");
      return;
    }
    if (password !== confirmPassword) {
      setFormMessage("Your passwords do not match.");
      return;
    }
    if (password.length < 10 || password.length > 128 || !/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
      setFormMessage("Password must be 10–128 characters and contain at least one letter and one number.");
      return;
    }
    if (!emailVerified || !mobileVerified) {
      setFormMessage("Verify both your email address and mobile number before creating your account.");
      return;
    }
    const hasIdentityInputs = selectedRole === "BORROWER" && Boolean(
      pan.trim() || gstin.trim() || bankAccountNumber.trim() || bankIfsc.trim(),
    );
    if (!privacyAccepted || (hasIdentityInputs && !identityConsent)) {
      setFormMessage(hasIdentityInputs
        ? "Accept the identity-verification consent before submitting the identity or bank details you entered."
        : "Accept the privacy notice to continue.");
      return;
    }

    const registration: RegistrationInput = {
      email: email.trim().toLowerCase(),
      mobile: mobile.replace(/\D/g, ""),
      password,
      name,
      role: selectedRole,
      ...(dateOfBirth ? { dateOfBirth } : {}),
      ...(emailVerificationToken ? { emailVerificationToken } : {}),
      ...(mobileVerificationToken ? { mobileVerificationToken } : {}),
      consents: {
        privacyNotice: privacyAccepted,
        identityVerification: selectedRole === "BORROWER" ? identityConsent : false,
      },
    };

    if (selectedRole === "BORROWER") {
      const addressLine1 = String(formData.get("addressLine1") ?? "").trim();
      const city = String(formData.get("city") ?? "").trim();
      const state = String(formData.get("state") ?? "").trim();
      const postalCode = String(formData.get("postalCode") ?? "").trim();
      const businessName = String(formData.get("businessName") ?? "").trim();
      const businessType = String(formData.get("businessType") ?? "");
      const udyamRegistrationNumber = String(formData.get("udyamRegistrationNumber") ?? "").trim().toUpperCase();
      const yearsOperatingRaw = String(formData.get("yearsOperating") ?? "").trim();
      const yearsOperating = yearsOperatingRaw ? Number(yearsOperatingRaw) : undefined;
      const monthlyRevenue = Number(formData.get("monthlyRevenue") ?? 0);
      const monthlyBusinessExpenses = Number(formData.get("monthlyBusinessExpenses") ?? 0);
      const existingMonthlyEmi = Number(formData.get("existingMonthlyEmi") ?? 0);

      if (normalizedPan && !isValidPan(normalizedPan)) {
        setFormMessage("Enter a structurally valid PAN (for example, ABCDE1234F), or leave it blank.");
        return;
      }
      if (normalizedPan && panCheck?.status !== "VERIFIED") {
        setFormMessage("Complete StampMitra sandbox PAN verification, or clear the optional PAN field.");
        return;
      }
      if (postalCode && !/^[1-9][0-9]{5}$/.test(postalCode)) {
        setFormMessage("Enter a valid 6-digit PIN code, or leave it blank.");
        return;
      }
      if (udyamRegistrationNumber && !/^UDYAM-[A-Z]{2}-[0-9]{2}-[0-9]{7}$/.test(udyamRegistrationNumber)) {
        setFormMessage("Enter a Udyam registration number in the format UDYAM-XX-00-0000000, or leave it blank.");
        return;
      }
      const financialValues = [monthlyRevenue, monthlyBusinessExpenses, existingMonthlyEmi];
      if (
        !businessName ||
        !["PROPRIETORSHIP", "PARTNERSHIP", "PRIVATE_LIMITED", "LLP", "PUBLIC_LIMITED", "OTHER"].includes(businessType) ||
        financialValues.some((value) => !Number.isFinite(value) || !Number.isInteger(value)) ||
        (yearsOperating !== undefined && (!Number.isFinite(yearsOperating) || yearsOperating < 0 || yearsOperating > 100)) ||
        monthlyRevenue <= 0 ||
        monthlyBusinessExpenses < 0 ||
        existingMonthlyEmi < 0
      ) {
        setFormMessage("Complete the business and monthly financial details with valid non-negative amounts. Enter 0 where you have no existing EMI or expense.");
        return;
      }
      if (normalizedGstin && !isValidGstinFormat(normalizedGstin)) {
        setFormMessage("GSTIN structure or checksum is invalid. Leave it blank if your business is not GST-registered.");
        return;
      }
      if (normalizedGstin && gstinCheck?.status !== "VERIFIED") {
        setFormMessage("You entered a GSTIN. Complete its StampMitra sandbox verification or clear the optional GSTIN field.");
        return;
      }
      const hasBankDetails = Boolean(bankAccountNumber.trim() || bankIfsc.trim());
      if (hasBankDetails && bankCheck?.status !== "VERIFIED") {
        setFormMessage("You entered bank details. Complete the StampMitra sandbox check or clear the optional bank fields.");
        return;
      }

      // Bank details and provider verification metadata are intentionally not
      // included: the backend registration contract has no fields for them.
      const borrowerFields: Partial<RegistrationInput> = {
        ...(normalizedPan ? { pan: normalizedPan } : {}),
        ...(normalizedGstin ? { gstin: normalizedGstin } : {}),
        ...(udyamRegistrationNumber ? { udyamRegistrationNumber } : {}),
        ...(addressLine1 ? { addressLine1 } : {}),
        ...(String(formData.get("addressLine2") ?? "").trim()
          ? { addressLine2: String(formData.get("addressLine2") ?? "").trim() }
          : {}),
        ...(city ? { city } : {}),
        ...(state ? { state } : {}),
        ...(postalCode ? { postalCode } : {}),
        businessName,
        businessType: businessType as BorrowerBusinessType,
        ...(yearsOperating !== undefined ? { yearsOperating } : {}),
        monthlyRevenue,
        monthlyBusinessExpenses,
        existingMonthlyEmi,
      };
      Object.assign(registration, borrowerFields);
    } else {
      const institutionName = String(formData.get("institutionName") ?? "").trim();
      if (!institutionName) {
        setFormMessage("Enter the institution or lending organisation you represent.");
        return;
      }
      Object.assign(registration, { institutionName });
    }

    setFormMessage("");
    setIsSubmitting(true);
    try {
      const session = await register(registration);
      router.replace(getDashboardPath(session.user.role));
      router.refresh();
    } catch (error) {
      setFormMessage(getAuthErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#F7F5F0] text-[#0B162C]">
      <Navbar />

      <section className="mx-auto w-full max-w-[1220px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8 lg:py-10">
        <div className="grid items-start border border-[#D9D5CC] bg-white shadow-[0_18px_50px_-38px_rgba(11,22,44,.32)] lg:grid-cols-[.92fr_1.08fr]">
          <aside className="relative flex min-h-0 flex-col justify-between overflow-hidden bg-[#0B162C] px-7 py-8 text-white sm:px-9 sm:py-10 lg:sticky lg:top-24 lg:min-h-[720px] lg:self-start xl:px-10 xl:py-11">
            <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full border border-white/10" />
            <div aria-hidden="true" className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full border border-[#D6BD80]/20" />

            <div className="relative z-10">
              <p className="flex items-center gap-3 text-[10px] font-semibold uppercase tracking-[.19em] text-[#DCC58F]">
                <span className="h-px w-8 bg-[#B99A58]" />
                Financial trust platform
              </p>

              <h1 className="mt-8 max-w-[440px] font-display text-[34px] font-semibold leading-[1.12] tracking-[-1.2px] sm:text-[40px]">
                One platform.<br />
                <span className="text-[#E8D5A7]">One trusted journey.</span>
              </h1>

              <p className="mt-5 max-w-[430px] text-[13px] leading-7 text-[#C5CEDB]">
                UdyamFlow brings borrowers and lenders together through transparent, intelligent and accountable lending.
              </p>

              <div className="mt-12">
                <p className="mb-4 text-[10px] font-semibold uppercase tracking-[.18em] text-[#DCC58F]">
                  A connected lending journey
                </p>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="min-h-[112px] border border-white/15 bg-[#111F38] p-3.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-semibold text-[#C9AE70]">01</span>
                      <Fingerprint size={16} className="text-[#E8D5A7]" />
                    </div>
                    <h2 className="mt-4 text-[12px] font-semibold text-white">Identity</h2>
                    <p className="mt-1 text-[10px] leading-4 text-[#AEB9CA]">Establish verified identity.</p>
                  </div>

                  <div className="min-h-[112px] border border-white/15 bg-[#111F38] p-3.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-semibold text-[#C9AE70]">02</span>
                      <ShieldCheck size={16} className="text-[#E8D5A7]" />
                    </div>
                    <h2 className="mt-4 text-[12px] font-semibold text-white">Assessment</h2>
                    <p className="mt-1 text-[10px] leading-4 text-[#AEB9CA]">Understand financial context.</p>
                  </div>

                  <div className="min-h-[112px] border border-white/15 bg-[#111F38] p-3.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-semibold text-[#C9AE70]">03</span>
                      <Landmark size={16} className="text-[#E8D5A7]" />
                    </div>
                    <h2 className="mt-4 text-[12px] font-semibold text-white">Decision</h2>
                    <p className="mt-1 text-[10px] leading-4 text-[#AEB9CA]">Keep lenders in control.</p>
                  </div>

                  <div className="min-h-[112px] border border-white/15 bg-[#111F38] p-3.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-semibold text-[#C9AE70]">04</span>
                      <CheckCircle2 size={16} className="text-[#E8D5A7]" />
                    </div>
                    <h2 className="mt-4 text-[12px] font-semibold text-white">Verification</h2>
                    <p className="mt-1 text-[10px] leading-4 text-[#AEB9CA]">Make records auditable.</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="relative z-10 mt-10 border-t border-white/15 pt-5">
              <div className="flex items-start gap-3">
                <LockKeyhole size={16} className="mt-0.5 shrink-0 text-[#E8D5A7]" />
                <p className="max-w-[360px] text-[10px] leading-5 text-[#AEB9CA]">
                  Built around explainable assessments, controlled lending decisions and verifiable financial records.
                </p>
              </div>
            </div>
          </aside>

          <div className="min-w-0 bg-white px-5 py-8 sm:px-8 sm:py-10 lg:px-10 lg:py-11 xl:px-12">
            <div className="mx-auto w-full max-w-[650px]">
              <p className="text-[10px] font-bold uppercase tracking-[.18em] text-[#9A742F]">
                Create your account
              </p>
              <h2 className="mt-3 font-display text-[29px] font-semibold tracking-[-1px] sm:text-[34px]">
                Get started with UdyamFlow
              </h2>
              <p className="mt-3 max-w-[540px] text-[12px] leading-6 text-[#697386]">
                Complete your account and borrower profile to support identity checks and future loan assessment.
              </p>

              { /* <div className="mt-6 flex items-start gap-3 border border-[#E9DFC9] bg-[#F8F5ED] px-3.5 py-3 text-[10px] leading-5 text-[#776747]">
                <Info size={15} className="mt-0.5 shrink-0" />
                <p>
                  <strong>Hackathon verification demo.</strong> EmailJS and 2Factor are reached through same-origin Next.js routes. If a provider is unavailable, a clearly labelled local demo OTP is shown; no message is sent in that fallback. {DEMO_AUTH_ENABLED ? "Demo authentication is enabled, so registration creates a local demo session and does not persist a backend account." : "Registration sends only the fields allowed by the backend contract. If the backend cannot be reached, the registration payload is logged and a local demo session is created."} StampMitra sandbox responses use synthetic fixtures. The backend does not store provider references or verification flags through this registration API.
                </p>
              </div> */}

              <form onSubmit={handleSubmit} className="mt-7 space-y-8">
                <section>
                  <div className="mb-4 flex items-center justify-between border-b border-[#E7E2D9] pb-2.5">
                    <h3 className="text-[12px] font-bold text-[#0B162C]">01 · Account details</h3>
                    <span className="text-[10px] text-[#8992A1]">Required</span>
                  </div>
                  <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {roles.map((role) => {
                      const Icon = role.icon;
                      const selected = selectedRole === role.id;
                      return (
                        <button key={role.id} type="button" onClick={() => { setSelectedRole(role.id); setFormMessage(""); }} aria-pressed={selected}
                          className={`relative flex min-h-[76px] items-center gap-3 border p-3.5 text-left transition-colors ${selected ? "border-[#0B162C] bg-[#F3F0E8]" : "border-[#DED9CF] bg-white hover:border-[#A88A4F]"}`}>
                          <Icon size={19} className={selected ? "text-[#9A742F]" : "text-[#697386]"} />
                          <span><strong className="block text-[11px] text-[#0B162C]">{role.title}</strong><small className="mt-1 block text-[9px] leading-4 text-[#8992A1]">{role.detail}</small></span>
                          {selected && <CheckCircle2 size={13} className="absolute right-2 top-2 text-[#1B6B4A]" />}
                        </button>
                      );
                    })}
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <label className={labelClass} htmlFor="fullName">Full legal name</label>
                      <div className="relative"><UserRound size={15} className="absolute left-3.5 top-[22px] text-[#8992A1]" /><input id="fullName" name="fullName" value={fullName} onChange={(event) => { setFullName(event.target.value); setPanCheck(null); setBankCheck(null); }} required maxLength={120} autoComplete="name" placeholder="As shown on your PAN" className={`${inputClass} pl-10`} /></div>
                    </div>
                    <div>
                      <label className={labelClass} htmlFor="dateOfBirth">Date of birth</label>
                      <div className="relative"><CalendarDays size={15} className="absolute left-3.5 top-[22px] text-[#8992A1]" /><input id="dateOfBirth" name="dateOfBirth" type="date" required className={`${inputClass} pl-10`} /></div>
                    </div>
                    <div>
                      <label className={labelClass} htmlFor="mobile">Mobile number</label>
                      <div className="relative"><Phone size={15} className="absolute left-3.5 top-[22px] text-[#8992A1]" /><span className="absolute left-10 top-[22px] text-[12px] text-[#657086]">+91</span><input id="mobile" name="mobile" value={mobile} onChange={(event) => { setMobile(event.target.value.replace(/\D/g, "").slice(0, 10)); setMobileVerified(false); setMobileVerificationToken(""); setMobileVerifiedAt(""); setMobileChallenge(null); setMobileOtpFeedback(null); }} inputMode="numeric" autoComplete="tel-national" pattern="[6-9][0-9]{9}" maxLength={10} placeholder="10-digit mobile" required className={`${inputClass} pl-[65px]`} /></div>
                      <OtpControl channel="SMS" destination={mobile} challenge={mobileChallenge} code={mobileOtp} verified={mobileVerified} busy={otpBusy === "SMS"} feedback={mobileOtpFeedback} onCodeChange={(value) => { setMobileOtp(value); setMobileOtpFeedback(null); }} onSend={() => void sendOtp("SMS")} onVerify={() => void verifyOtp("SMS")} />
                      
                    </div>
                    <div className="sm:col-span-2">
                      <label className={labelClass} htmlFor="email">Email address</label>
                      <div className="relative"><Mail size={15} className="absolute left-3.5 top-[22px] text-[#8992A1]" /><input id="email" name="email" type="email" value={email} onChange={(event) => { setEmail(event.target.value); setEmailVerified(false); setEmailVerificationToken(""); setEmailVerifiedAt(""); setEmailChallenge(null); setEmailOtpFeedback(null); }} autoComplete="email" maxLength={254} placeholder="you@example.com" required className={`${inputClass} pl-10`} /></div>
                      <OtpControl channel="EMAIL" destination={email} challenge={emailChallenge} code={emailOtp} verified={emailVerified} busy={otpBusy === "EMAIL"} feedback={emailOtpFeedback} onCodeChange={(value) => { setEmailOtp(value); setEmailOtpFeedback(null); }} onSend={() => void sendOtp("EMAIL")} onVerify={() => void verifyOtp("EMAIL")} />
                      
                    </div>
                    <div>
                      <label className={labelClass} htmlFor="password">Password</label>
                      <div className="relative"><input id="password" name="password" type={showPassword ? "text" : "password"} required minLength={10} maxLength={128} autoComplete="new-password" placeholder="Create a password" className={`${inputClass} pr-11`} /><button type="button" onClick={() => setShowPassword((v) => !v)} aria-label={showPassword ? "Hide password" : "Show password"} className="absolute right-0 top-2 flex h-10 w-10 items-center justify-center text-[#8992A1]">{showPassword ? <EyeOff size={16} /> : <Eye size={16} />}</button></div>
                      <p className="mt-1 text-[9px] text-[#8992A1]">10–128 characters; include a letter and a number.</p>
                    </div>
                    <div>
                      <label className={labelClass} htmlFor="confirmPassword">Confirm password</label>
                      <div className="relative"><input id="confirmPassword" name="confirmPassword" type={showConfirmPassword ? "text" : "password"} required minLength={10} maxLength={128} autoComplete="new-password" placeholder="Re-enter password" className={`${inputClass} pr-11`} /><button type="button" onClick={() => setShowConfirmPassword((v) => !v)} aria-label={showConfirmPassword ? "Hide password" : "Show password"} className="absolute right-0 top-2 flex h-10 w-10 items-center justify-center text-[#8992A1]">{showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}</button></div>
                    </div>
                  </div>
                </section>

                {selectedRole === "BORROWER" ? (
                  <>
                    <section>
                      <div className="mb-3 flex items-center justify-between border-b border-[#EEE8DF] pb-2"><h3 className="text-[12px] font-bold text-[#0B162C]">02 · Identity and address</h3><span className="text-[10px] text-[#8992A1]">Borrower profile</span></div>
                      <div className="mb-4 border border-[#E5DDCC] bg-[#F8F6F0] p-3">
                        <label className="flex cursor-pointer items-start gap-2 text-[10px] leading-5 text-[#66552F]"><input type="checkbox" checked={identityConsent} onChange={(event) => setIdentityConsent(event.target.checked)} className="mt-1 accent-[#9A742F]" /><span><strong>Consent to identity verification:</strong> I authorise UdyamFlow to send the PAN, GSTIN and bank details I enter to StampMitra for sandbox verification. I understand sandbox responses are synthetic test results, not real government or bank confirmation.</span></label>
                        {!identityConsent && <p className="mt-1 text-[9px] text-[#8A682C]">Accept this consent to enable the verification buttons.</p>}
                      </div>
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                          <label className={labelClass} htmlFor="pan">PAN <span className="font-normal text-[#8992A1]">(optional)</span></label>
                          <div className="relative"><Fingerprint size={15} className="absolute left-3.5 top-[22px] text-[#8992A1]" /><input id="pan" name="pan" value={pan} onChange={(event) => { setPan(event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 10)); setPanCheck(null); }} maxLength={10} autoCapitalize="characters" placeholder="ABCDE1234F (optional)" className={`${inputClass} pl-10 uppercase`} /></div>
                          <button type="button" onClick={() => void verifyPan()} disabled={verificationBusy !== null || !identityConsent || !pan || !fullName.trim()} className="mt-2 h-9 w-full rounded-sm border border-[#9A742F] bg-[#FBF7EE] px-3 text-[10px] font-bold text-[#795B24] hover:bg-[#F5EBD8] disabled:cursor-not-allowed disabled:opacity-50">{verificationBusy === "PAN" ? "Verifying PAN..." : "Verify PAN with StampMitra Sandbox"}</button>
                          <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
                            <button type="button" onClick={() => { setFullName("Rahul Kumar"); setPan("SNDBX0001F"); setPanCheck(null); }} className="text-[9px] font-semibold text-[#8A682C] underline">Fill valid PAN sample</button>
                            <button type="button" onClick={() => { setFullName("Rahul Kumar"); setPan("SNDBX0002F"); setPanCheck(null); }} className="text-[9px] font-semibold text-[#8A682C] underline">Fill not-found sample</button>
                            <button type="button" onClick={() => { setFullName("Rahul Kumar"); setPan("SNDBX0003F"); setPanCheck(null); }} className="text-[9px] font-semibold text-[#8A682C] underline">Fill name-mismatch sample</button>
                          </div>
                          <p className="mt-1 text-[9px] text-[#8992A1]">Sandbox fixtures use the test name Rahul Kumar. They are synthetic, not real PAN records.</p>
                          <ProviderCheckFeedback result={panCheck} />
                        </div>
                        <div>
                          <label className={labelClass} htmlFor="gstin">GSTIN <span className="font-normal text-[#8992A1]">(if registered)</span></label>
                          <input id="gstin" name="gstin" value={gstin} onChange={(event) => { setGstin(event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 15)); setGstinCheck(null); }} maxLength={15} autoCapitalize="characters" placeholder="15-character GSTIN" className={`${inputClass} uppercase`} />
                          <button type="button" onClick={() => void verifyGstin()} disabled={verificationBusy !== null || !identityConsent || !gstin} className="mt-2 h-9 w-full rounded-sm border border-[#9A742F] bg-[#FBF7EE] px-3 text-[10px] font-bold text-[#795B24] hover:bg-[#F5EBD8] disabled:cursor-not-allowed disabled:opacity-50">{verificationBusy === "GSTIN" ? "Verifying GSTIN..." : "Verify GSTIN with StampMitra Sandbox"}</button>
                          <button type="button" onClick={() => { setGstin("07SNDBX0001F1ZS"); setBusinessName("Sandbox Traders"); setGstinCheck(null); }} className="mt-2 text-[9px] font-semibold text-[#8A682C] underline">Fill valid GSTIN sandbox sample</button>
                          <ProviderCheckFeedback result={gstinCheck} />
                          <p className="mt-1 text-[9px] text-[#8992A1]">Optional when the business is not GST-registered. If entered, verify it before registration.</p>
                        </div>
                        <div className="sm:col-span-2 border border-[#DED9CF] bg-[#FAF9F6] p-3">
                          <div className="mb-2 flex items-center justify-between gap-2"><h4 className="text-[11px] font-bold text-[#0B162C]">Bank account verification</h4><span className="text-[9px] text-[#8992A1]">Optional at signup</span></div>
                          <p className="mb-3 text-[9px] leading-4 text-[#8992A1]">Test beneficiary account and name matching through StampMitra sandbox. The current backend registration contract does not store bank-account details; this check is a demo-only preview.</p>
                          <div className="mb-3 flex flex-wrap gap-2">
                            <button type="button" onClick={() => { setBankAccountNumber("900000000001"); setBankIfsc("SNDB0000001"); setBankAccountName("Ravi Kumar"); setBankCheck(null); }} className="text-[9px] font-semibold text-[#8A682C] underline">Fill valid sandbox sample</button>
                            <button type="button" onClick={() => { setBankAccountNumber("900000000002"); setBankIfsc("SNDB0000001"); setBankAccountName("Ravi Kumar"); setBankCheck(null); }} className="text-[9px] font-semibold text-[#8A682C] underline">Fill invalid-account sample</button>
                            <button type="button" onClick={() => { setBankAccountNumber("900000000003"); setBankIfsc("SNDB0000001"); setBankAccountName("Ravi Kumar"); setBankCheck(null); }} className="text-[9px] font-semibold text-[#8A682C] underline">Fill name-mismatch sample</button>
                          </div>
                          <div className="grid gap-3 sm:grid-cols-2">
                            <div><label className={labelClass} htmlFor="bankAccountNumber">Bank account number</label><input id="bankAccountNumber" value={bankAccountNumber} onChange={(event) => { setBankAccountNumber(event.target.value.replace(/\D/g, "").slice(0, 18)); setBankCheck(null); }} inputMode="numeric" maxLength={18} placeholder="9–18 digit account number" className={inputClass} /></div>
                            <div><label className={labelClass} htmlFor="bankIfsc">IFSC code</label><input id="bankIfsc" value={bankIfsc} onChange={(event) => { setBankIfsc(event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 11)); setBankCheck(null); }} maxLength={11} autoCapitalize="characters" placeholder="e.g. ICIC0001234" className={`${inputClass} uppercase`} /></div>
                            <div className="sm:col-span-2"><label className={labelClass} htmlFor="bankAccountName">Account holder name <span className="font-normal text-[#8992A1]">(defaults to full legal name)</span></label><input id="bankAccountName" value={bankAccountName} onChange={(event) => { setBankAccountName(event.target.value); setBankCheck(null); }} maxLength={120} placeholder={fullName || "Name registered with the bank"} className={inputClass} /></div>
                          </div>
                          <button type="button" onClick={() => void verifyBankAccount()} disabled={verificationBusy !== null || !identityConsent || !bankAccountNumber || !bankIfsc || !(bankAccountName.trim() || fullName.trim())} className="mt-3 h-9 w-full rounded-sm border border-[#9A742F] bg-[#FBF7EE] px-3 text-[10px] font-bold text-[#795B24] hover:bg-[#F5EBD8] disabled:cursor-not-allowed disabled:opacity-50">{verificationBusy === "BANK" ? "Verifying bank account..." : "Verify bank account with StampMitra Sandbox"}</button>
                          <ProviderCheckFeedback result={bankCheck} />
                          {!identityConsent && <p className="mt-1 text-[9px] text-[#8992A1]">Accept the identity-verification consent above to enable this check.</p>}
                        </div>
                        <div className="sm:col-span-2">
                          <label className={labelClass} htmlFor="addressLine1">Current residential address</label>
                          <input id="addressLine1" name="addressLine1" maxLength={180} placeholder="House / street / locality (optional)" className={inputClass} />
                        </div>
                        <div className="sm:col-span-2">
                          <label className={labelClass} htmlFor="addressLine2">Address line 2 <span className="font-normal text-[#8992A1]">(optional)</span></label>
                          <input id="addressLine2" name="addressLine2" maxLength={180} placeholder="Area / landmark" className={inputClass} />
                        </div>
                        <div><label className={labelClass} htmlFor="city">City</label><input id="city" name="city" maxLength={80} placeholder="City (optional)" className={inputClass} /></div>
                        <div><label className={labelClass} htmlFor="state">State</label><select id="state" name="state" defaultValue="" className={inputClass}><option value="" disabled>Select state</option>{["Andhra Pradesh","Arunachal Pradesh","Assam","Bihar","Chhattisgarh","Goa","Gujarat","Haryana","Himachal Pradesh","Jharkhand","Karnataka","Kerala","Madhya Pradesh","Maharashtra","Manipur","Meghalaya","Mizoram","Nagaland","Odisha","Punjab","Rajasthan","Sikkim","Tamil Nadu","Telangana","Tripura","Uttar Pradesh","Uttarakhand","West Bengal","Delhi","Jammu and Kashmir","Ladakh","Puducherry"].map((state) => <option key={state} value={state}>{state}</option>)}</select></div>
                        <div><label className={labelClass} htmlFor="postalCode">PIN code</label><div className="relative"><MapPin size={15} className="absolute left-3.5 top-[22px] text-[#8992A1]" /><input id="postalCode" name="postalCode" inputMode="numeric" pattern="[1-9][0-9]{5}" maxLength={6} placeholder="6-digit PIN (optional)" className={`${inputClass} pl-10`} /></div></div>
                      </div>
                      { /* <div className="mt-4 border border-[#E9DFC9] bg-[#F8F2E7] p-3 text-[10px] leading-5 text-[#776747]">
                        <strong className="text-[#6E542B]">Aadhaar:</strong> Do not enter your full Aadhaar number here. Complete Aadhaar identity verification later through a consent-based UIDAI Secure QR / offline e-KYC flow. A 12-digit number and Verhoeff checksum only detect some typing errors; they do not prove that the Aadhaar belongs to you.
                      </div> */ }
                    </section>

                    <section>
                      <div className="mb-3 flex items-center justify-between border-b border-[#EEE8DF] pb-2"><h3 className="text-[12px] font-bold text-[#0B162C]">03 · Business and cash-flow profile</h3><span className="text-[10px] text-[#8992A1]">Used for preliminary assessment</span></div>
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div className="sm:col-span-2"><label className={labelClass} htmlFor="businessName">Business / enterprise name</label><div className="relative"><Building2 size={15} className="absolute left-3.5 top-[22px] text-[#8992A1]" /><input id="businessName" name="businessName" value={businessName} onChange={(event) => { setBusinessName(event.target.value); setGstinCheck(null); }} required maxLength={140} placeholder="Registered or trading name" className={`${inputClass} pl-10`} /></div></div>
                        <div><label className={labelClass} htmlFor="businessType">Business constitution</label><select id="businessType" name="businessType" defaultValue="" required className={inputClass}><option value="" disabled>Select business type</option><option value="PROPRIETORSHIP">Sole proprietorship</option><option value="PARTNERSHIP">Partnership</option><option value="LLP">LLP</option><option value="PRIVATE_LIMITED">Private limited company</option><option value="PUBLIC_LIMITED">Public limited company</option><option value="OTHER">Other</option></select></div>
                        <div><label className={labelClass} htmlFor="yearsOperating">Years in operation</label><input id="yearsOperating" name="yearsOperating" type="number" min="0" max="100" step="0.5" placeholder="e.g. 3 (optional)" className={inputClass} /></div>
                        <div><label className={labelClass} htmlFor="monthlyRevenue">Average monthly business revenue (₹)</label><input id="monthlyRevenue" name="monthlyRevenue" type="number" min="1" step="1" required placeholder="e.g. 250000" className={inputClass} /></div>
                        <div><label className={labelClass} htmlFor="monthlyBusinessExpenses">Average monthly business expenses (₹)</label><input id="monthlyBusinessExpenses" name="monthlyBusinessExpenses" type="number" min="0" step="1" required placeholder="e.g. 120000" className={inputClass} /></div>
                        <div><label className={labelClass} htmlFor="existingMonthlyEmi">Existing monthly loan/EMI commitments (₹)</label><input id="existingMonthlyEmi" name="existingMonthlyEmi" type="number" min="0" step="1" required placeholder="Enter 0 if none" className={inputClass} /></div>
                        <div><label className={labelClass} htmlFor="udyamRegistrationNumber">Udyam registration number <span className="font-normal text-[#8992A1]">(optional)</span></label><input id="udyamRegistrationNumber" name="udyamRegistrationNumber" maxLength={25} placeholder="UDYAM-XX-00-0000000" className={inputClass} /></div>
                      </div>
                      <p className="mt-3 text-[9px] leading-4 text-[#8992A1]">These are self-declared figures at signup. They must be corroborated later with permitted bank-statement / Account Aggregator data, GST records, invoices or other evidence. They are not verified income.</p>
                    </section>
                  </>
                ) : (
                  <section>
                    <div className="mb-3 border-b border-[#EEE8DF] pb-2"><h3 className="text-[12px] font-bold text-[#0B162C]">02 · Lending organisation</h3></div>
                    <label className={labelClass} htmlFor="institutionName">Institution / organisation name</label>
                    <input id="institutionName" name="institutionName" required maxLength={160} placeholder="Your bank, NBFC or lending organisation" className={inputClass} />
                    <p className="mt-2 text-[10px] leading-5 text-[#8992A1]">Lender accounts may require separate organisation and authorised-representative verification before gaining access to borrower data or credit-bureau services.</p>
                  </section>
                )}

                <section>
                  <div className="mb-3 border-b border-[#EEE8DF] pb-2"><h3 className="text-[12px] font-bold text-[#0B162C]">04 · Privacy and verification permissions</h3></div>
                  <label className="flex cursor-pointer items-start gap-3 text-[10px] leading-5 text-[#596477]"><input type="checkbox" checked={privacyAccepted} onChange={(event) => setPrivacyAccepted(event.target.checked)} className="mt-1 accent-[#9A742F]" /><span>I have read and accept the UdyamFlow Privacy Notice and understand how my registration information will be used and protected.</span></label>
                  { /* <div className="mt-3 border border-[#E2DDD4] bg-[#F8F7F3] p-3 text-[10px] leading-5 text-[#737C8B]">
                    <strong className="text-[#344057]">Credit-bureau consent is separate.</strong> This registration does not authorise a CIBIL inquiry. UdyamFlow must show the specific lender, purpose, data requested and applicable notice and obtain your explicit consent at the time of a loan application before requesting a report.
                  </div> */ }
                </section>

                {formMessage && <div role="alert" aria-live="polite" className="border border-[#E5DED2] bg-[#F5F1E9] p-3 text-[10px] leading-5 text-[#596477]">{formMessage}</div>}

                <button type="submit" disabled={isSubmitting} className="group flex h-12 w-full items-center justify-center gap-3 border border-[#0B162C] bg-[#0B162C] px-5 text-[12px] font-semibold text-white transition-colors hover:bg-[#192943] disabled:cursor-not-allowed disabled:opacity-65">
                  {isSubmitting ? "Creating account..." : "Create account"}
                  {!isSubmitting && <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />}
                </button>
              </form>

              <div className="mt-7 border-t border-[#E5DED2] pt-5 text-center">
                <p className="text-[12px] text-[#697386]">
                  Already have an account? 
                  <Link href="/login" className="font-semibold text-[#8A6B32] hover:text-[#0B162C]">
                    Sign in
                  </Link>
                </p>
              </div>

              <div className="mt-5 flex items-center justify-center gap-2 text-[10px] text-[#8992A1]">
                <LockKeyhole size={13} />
                Your account details are handled securely.
              </div>
            </div>
          </div>
        </div>

        <footer className="mt-5 flex flex-col justify-between gap-2 text-[10px] text-[#8992A1] sm:flex-row">
          <span>© 2026 UdyamFlow. Building financial trust.</span>
          <span>A transparent and accountable lending ecosystem.</span>
        </footer>
      </section>
    </main>
  );
}
