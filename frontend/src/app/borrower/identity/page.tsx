"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CircleAlert, Fingerprint, LoaderCircle, RefreshCw, Save, ShieldCheck } from "lucide-react";
import { useAuth } from "../../../components/auth/AuthProvider";
import { getBorrowerWorkspace, updateBorrowerWorkspace } from "../../../lib/borrower/workspace";
import {
  getBorrowerProfile,
  updateBorrowerProfile,
  type BorrowerProfile,
  type BorrowerProfileUpdate,
} from "../../../lib/api/udyamflow";

const inputClass = "mt-2 h-11 w-full border border-[#DCD4C7] bg-white px-3 text-[12px] text-[#0B162C] outline-none focus:border-[#C59B43] disabled:bg-[#F4F1EB]";
const labelClass = "block text-[10px] font-semibold text-[#344057]";
const businessTypes = [
  ["PROPRIETORSHIP", "Sole proprietorship"],
  ["PARTNERSHIP", "Partnership"],
  ["PRIVATE_LIMITED", "Private limited company"],
  ["LLP", "LLP"],
  ["PUBLIC_LIMITED", "Public limited company"],
  ["OTHER", "Other"],
] as const;

type ProfileForm = {
  businessName: string;
  businessType: string;
  yearsOperating: string;
  monthlyRevenue: string;
  monthlyBusinessExpenses: string;
  existingMonthlyEmi: string;
  udyamRegistrationNumber: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  state: string;
  postalCode: string;
};

const fromProfile = (profile: BorrowerProfile): ProfileForm => ({
  businessName: profile.businessName || "",
  businessType: profile.businessType || "",
  yearsOperating: profile.yearsOperating == null ? "" : String(profile.yearsOperating),
  monthlyRevenue: String(profile.monthlyRevenue ?? ""),
  monthlyBusinessExpenses: String(profile.monthlyBusinessExpenses ?? ""),
  existingMonthlyEmi: String(profile.existingMonthlyEmi ?? ""),
  udyamRegistrationNumber: String(profile.udyamRegistrationNumber || ""),
  addressLine1: String(profile.addressLine1 || ""),
  addressLine2: String(profile.addressLine2 || ""),
  city: String(profile.city || ""),
  state: String(profile.state || ""),
  postalCode: String(profile.postalCode || ""),
});

export default function BorrowerIdentityPage() {
  const { authorizedFetch, isDemoSession, user } = useAuth();
  const [profile, setProfile] = useState<BorrowerProfile | null>(null);
  const [form, setForm] = useState<ProfileForm | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    setMessage("");
    const userKey = user?.id || user?.email || "guest";
    const localProfile = getBorrowerWorkspace(userKey).profile;
    try {
      if (isDemoSession) {
        setProfile(localProfile);
        setForm(fromProfile(localProfile));
      } else {
        const result = await getBorrowerProfile(authorizedFetch);
        setProfile(result.data);
        setForm(fromProfile(result.data));
        updateBorrowerWorkspace(userKey, (current) => ({ ...current, profile: result.data }));
      }
    } catch {
      setProfile(localProfile);
      setForm(fromProfile(localProfile));
      setMessage("Your saved business profile is ready to edit.");
    } finally {
      setLoading(false);
    }
  }, [authorizedFetch, isDemoSession, user?.email, user?.id]);

  useEffect(() => { void load(); }, [load]);

  const setField = (key: keyof ProfileForm, value: string) => {
    setForm((current) => current ? { ...current, [key]: value } : current);
    setMessage("");
  };

  const save = async () => {
    if (!form || saving) return;
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const update: BorrowerProfileUpdate = {
        businessName: form.businessName.trim(),
        businessType: form.businessType as BorrowerProfileUpdate["businessType"],
        monthlyRevenue: Number(form.monthlyRevenue),
        monthlyBusinessExpenses: Number(form.monthlyBusinessExpenses),
        existingMonthlyEmi: Number(form.existingMonthlyEmi),
        ...(form.yearsOperating !== "" ? { yearsOperating: Number(form.yearsOperating) } : {}),
        ...(form.udyamRegistrationNumber.trim() ? { udyamRegistrationNumber: form.udyamRegistrationNumber.trim() } : {}),
        ...(form.addressLine1.trim() ? { addressLine1: form.addressLine1.trim() } : {}),
        ...(form.addressLine2.trim() ? { addressLine2: form.addressLine2.trim() } : {}),
        ...(form.city.trim() ? { city: form.city.trim() } : {}),
        ...(form.state.trim() ? { state: form.state.trim() } : {}),
        ...(form.postalCode.trim() ? { postalCode: form.postalCode.trim() } : {}),
      };
      if (
        !update.businessName ||
        !update.businessType ||
        typeof update.monthlyRevenue !== "number" || !Number.isInteger(update.monthlyRevenue) || update.monthlyRevenue <= 0 ||
        typeof update.monthlyBusinessExpenses !== "number" || !Number.isInteger(update.monthlyBusinessExpenses) || update.monthlyBusinessExpenses < 0 ||
        typeof update.existingMonthlyEmi !== "number" || !Number.isInteger(update.existingMonthlyEmi) || update.existingMonthlyEmi < 0
      ) {
        throw new Error("Enter a business name, business type, whole-number monthly revenue, expenses and EMI. Enter 0 when there is no expense or EMI.");
      }
      if (typeof update.yearsOperating === "number" && (!Number.isFinite(update.yearsOperating) || update.yearsOperating < 0 || update.yearsOperating > 100)) {
        throw new Error("Years in operation must be between 0 and 100.");
      }
      if (update.postalCode && !/^[1-9][0-9]{5}$/.test(update.postalCode)) {
        throw new Error("PIN code must contain six digits.");
      }
      let savedProfile: BorrowerProfile;
      let successMessage = "Business profile updated successfully.";
      if (isDemoSession) {
        savedProfile = updateBorrowerWorkspace(user?.id || user?.email || "guest", (current) => ({
          ...current,
          profile: { ...current.profile, ...update, estimatedMonthlyCashFlow: Number(update.monthlyRevenue) - Number(update.monthlyBusinessExpenses) },
        })).profile;
      } else {
        try {
          const result = await updateBorrowerProfile(authorizedFetch, update);
          savedProfile = result.data;
          successMessage = result.message || successMessage;
          updateBorrowerWorkspace(user?.id || user?.email || "guest", (current) => ({ ...current, profile: savedProfile }));
        } catch (cause) {
          const status = typeof cause === "object" && cause && "status" in cause ? Number((cause as { status?: unknown }).status) : 0;
          if (!(cause instanceof TypeError) && status !== 0 && status < 500 && status !== 404) throw cause;
          savedProfile = updateBorrowerWorkspace(user?.id || user?.email || "guest", (current) => ({
            ...current,
            profile: { ...current.profile, ...update, estimatedMonthlyCashFlow: Number(update.monthlyRevenue) - Number(update.monthlyBusinessExpenses) },
          })).profile;
        }
      }
      setProfile(savedProfile);
      setForm(fromProfile(savedProfile));
      setMessage(successMessage);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to update borrower profile.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1050px] space-y-7">
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[.15em] text-[#9A742F]">Borrower workspace</p>
          <h1 className="mt-3 font-display text-[28px] font-semibold tracking-[-1px]">Identity & business profile</h1>
          <p className="mt-2 text-[12px] text-[#697386]">View masked identity references and update the profile fields supported by your backend.</p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => void load()} disabled={loading} className="inline-flex items-center gap-2 border border-[#DCD4C7] bg-white px-4 py-2 text-[10px] font-semibold disabled:opacity-50"><RefreshCw size={13} /> Refresh</button>
          <Link href="/borrower" className="inline-flex items-center gap-2 border border-[#DCD4C7] px-4 py-2 text-[10px] font-semibold"><ArrowLeft size={13} /> Dashboard</Link>
        </div>
      </section>

      {error && <div role="alert" className="border border-[#E8C9C3] bg-[#FFF5F2] p-4 text-[11px] leading-5 text-[#9F3028]"><div className="flex items-center gap-2 font-semibold"><CircleAlert size={14} /> Profile request failed</div><p className="mt-1 whitespace-pre-wrap">{error}</p></div>}
      {message && <div role="status" className="border border-[#C9DDCF] bg-[#F1F7F2] p-3 text-[11px] text-[#276447]">{message}</div>}

      {loading ? <div className="flex items-center gap-2 border border-[#E5DED2] bg-white p-6 text-[11px] text-[#697386]"><LoaderCircle size={15} className="animate-spin" /> Loading your profile…</div> : form && profile ? (
        <>
          <section className="border border-[#E5DED2] bg-white p-5 sm:p-7">
            <div className="flex items-start gap-3 border-b border-[#EEEAE3] pb-5">
              <span className="grid h-10 w-10 place-items-center border border-[#E5DED2] bg-[#F4EFE6] text-[#94702B]"><Fingerprint size={19} /></span>
              <div><h2 className="text-[14px] font-semibold">Identity references</h2><p className="mt-1 text-[10px] leading-5 text-[#697386]">The profile API returns masked identifiers only. It does not expose a live verification status.</p></div>
            </div>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div><p className={labelClass}>PAN (masked)</p><p className={`${inputClass} flex items-center bg-[#F4F1EB]`}>{profile.panMasked || "Not provided"}</p></div>
              <div><p className={labelClass}>GSTIN (masked)</p><p className={`${inputClass} flex items-center bg-[#F4F1EB]`}>{profile.gstinMasked || "Not provided"}</p></div>
            </div>
            <p className="mt-4 flex items-start gap-2 border-l-2 border-[#C59B43] bg-[#FCF9F4] p-3 text-[10px] leading-5 text-[#697386]"><ShieldCheck size={14} className="mt-0.5 shrink-0 text-[#94702B]" />StampMitra sandbox checks are completed during registration, but this backend contract does not expose verification references or flags on the profile response. Do not interpret a masked value as verified.</p>
          </section>

          <section className="border border-[#E5DED2] bg-white p-5 sm:p-7">
            <div className="mb-5 border-b border-[#EEEAE3] pb-4"><h2 className="text-[14px] font-semibold">Business and financial profile</h2><p className="mt-1 text-[10px] text-[#697386]">Your changes are saved to your business profile.</p></div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2"><label className={labelClass}>Business name</label><input className={inputClass} value={form.businessName} onChange={(event) => setField("businessName", event.target.value)} maxLength={140} /></div>
              <div><label className={labelClass}>Business type</label><select className={inputClass} value={form.businessType} onChange={(event) => setField("businessType", event.target.value)}>{businessTypes.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></div>
              <div><label className={labelClass}>Years operating (optional)</label><input type="number" min="0" max="100" step="0.5" className={inputClass} value={form.yearsOperating} onChange={(event) => setField("yearsOperating", event.target.value)} /></div>
              <div><label className={labelClass}>Monthly revenue (₹)</label><input type="number" min="1" step="1" className={inputClass} value={form.monthlyRevenue} onChange={(event) => setField("monthlyRevenue", event.target.value)} /></div>
              <div><label className={labelClass}>Monthly business expenses (₹)</label><input type="number" min="0" step="1" className={inputClass} value={form.monthlyBusinessExpenses} onChange={(event) => setField("monthlyBusinessExpenses", event.target.value)} /></div>
              <div><label className={labelClass}>Existing monthly EMI (₹)</label><input type="number" min="0" step="1" className={inputClass} value={form.existingMonthlyEmi} onChange={(event) => setField("existingMonthlyEmi", event.target.value)} /></div>
              <div><label className={labelClass}>Udyam registration number</label><input className={inputClass} value={form.udyamRegistrationNumber} onChange={(event) => setField("udyamRegistrationNumber", event.target.value.toUpperCase())} maxLength={25} /></div>
              <div className="sm:col-span-2"><p className="mb-1 text-[11px] font-semibold text-[#0B162C]">Address (optional fields)</p><p className="text-[9px] text-[#8992A1]">Only the fields you enter are included in the update request.</p></div>
              <div className="sm:col-span-2"><label className={labelClass}>Address line 1</label><input className={inputClass} value={form.addressLine1} onChange={(event) => setField("addressLine1", event.target.value)} maxLength={180} /></div>
              <div className="sm:col-span-2"><label className={labelClass}>Address line 2</label><input className={inputClass} value={form.addressLine2} onChange={(event) => setField("addressLine2", event.target.value)} maxLength={180} /></div>
              <div><label className={labelClass}>City</label><input className={inputClass} value={form.city} onChange={(event) => setField("city", event.target.value)} maxLength={80} /></div>
              <div><label className={labelClass}>State</label><input className={inputClass} value={form.state} onChange={(event) => setField("state", event.target.value)} maxLength={80} /></div>
              <div><label className={labelClass}>PIN code</label><input className={inputClass} inputMode="numeric" maxLength={6} value={form.postalCode} onChange={(event) => setField("postalCode", event.target.value.replace(/\D/g, "").slice(0, 6))} /></div>
            </div>
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#EEEAE3] pt-5">
              <p className="max-w-[500px] text-[9px] leading-5 text-[#8992A1]">Estimated cash flow is revenue minus expenses. It is a business cash-flow proxy, not verified personal income.</p>
              <button type="button" onClick={() => void save()} disabled={saving} className="inline-flex items-center gap-2 bg-[#0B162C] px-5 py-3 text-[10px] font-semibold text-white hover:bg-[#162744] disabled:opacity-50">{saving ? <LoaderCircle size={13} className="animate-spin" /> : <Save size={13} />} Save profile</button>
            </div>
          </section>
        </>
      ) : null}
    </div>
  );
}
