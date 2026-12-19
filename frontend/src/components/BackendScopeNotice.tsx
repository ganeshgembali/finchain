import Link from "next/link";
import { ArrowLeft, FileClock, Info } from "lucide-react";

export default function BackendScopeNotice({
  eyebrow = "Backend integration status",
  title,
  description,
  backHref = "/borrower",
  backLabel = "Back to workspace",
}: {
  eyebrow?: string;
  title: string;
  description: string;
  backHref?: string;
  backLabel?: string;
}) {
  return (
    <main className="min-h-[60vh] bg-[#FCF9F4] px-5 py-10 text-[#0B162C] sm:px-8">
      <div className="mx-auto max-w-[850px]">
        <p className="text-[10px] font-bold uppercase tracking-[.16em] text-[#94702B]">{eyebrow}</p>
        <h1 className="mt-3 font-display text-[28px] font-semibold tracking-[-1px]">{title}</h1>
        <div className="mt-6 flex items-start gap-3 border border-[#E5DED2] bg-white p-5 sm:p-7">
          <span className="grid h-10 w-10 shrink-0 place-items-center border border-[#E5DED2] bg-[#F4EFE6] text-[#94702B]"><FileClock size={19} /></span>
          <div>
            <p className="text-[12px] font-semibold">This capability is not exposed by the current backend.</p>
            <p className="mt-2 text-[11px] leading-6 text-[#697386]">{description}</p>
            <p className="mt-4 flex items-start gap-2 border-l-2 border-[#C59B43] bg-[#FCF9F4] p-3 text-[10px] leading-5 text-[#776747]"><Info size={13} className="mt-0.5 shrink-0" />No sample records or simulated actions are shown as real account activity.</p>
            <Link href={backHref} className="mt-5 inline-flex items-center gap-2 text-[10px] font-semibold text-[#94702B] hover:text-[#0B162C]"><ArrowLeft size={13} /> {backLabel}</Link>
          </div>
        </div>
      </div>
    </main>
  );
}
