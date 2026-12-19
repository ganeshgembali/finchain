"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Download, Eye, FileCheck2, FileImage, FileText, FolderLock, HardDrive, LoaderCircle, ShieldCheck, Trash2, UploadCloud, X } from "lucide-react";
import { useAuth } from "../../../components/auth/AuthProvider";
import { useBorrowerWorkspace } from "../../../lib/borrower/useBorrowerWorkspace";
import { deleteDocument, readDocument, storeDocument } from "../../../lib/borrower/documentVault";
import type { BorrowerDocument } from "../../../lib/borrower/workspace";

const categories: Array<{ value: BorrowerDocument["category"]; label: string }> = [
  { value: "IDENTITY", label: "Identity" },
  { value: "BUSINESS", label: "Business registration" },
  { value: "FINANCIAL", label: "Financial records" },
  { value: "OTHER", label: "Other" },
];
const readableSize = (bytes: number) => bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;

export default function BorrowerDocumentsPage() {
  const { authorizedFetch, isDemoSession, user } = useAuth();
  const { workspace, update } = useBorrowerWorkspace(user, isDemoSession, authorizedFetch);
  const [category, setCategory] = useState<BorrowerDocument["category"]>("BUSINESS");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [preview, setPreview] = useState<{ url: string; fileName: string; mimeType: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const documents = workspace?.documents || [];

  const addFiles = async (files: FileList | null) => {
    if (!files?.length || busy) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const accepted = Array.from(files);
      for (const file of accepted) {
        if (!/[.]pdf$/i.test(file.name) && !["image/jpeg", "image/png"].includes(file.type)) throw new Error(`${file.name}: use a PDF, JPG or PNG file.`);
        if (file.size > 12 * 1024 * 1024) throw new Error(`${file.name}: file size must be 12 MB or less.`);
      }
      const newDocuments: BorrowerDocument[] = [];
      for (const file of accepted) {
        const id = `doc-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
        await storeDocument(id, file);
        newDocuments.push({ id, name: file.name.replace(/\.[^.]+$/, ""), category, fileName: file.name, fileSize: file.size, mimeType: file.type || "application/pdf", addedAt: new Date().toISOString(), status: "READY" });
      }
      update((current) => ({ ...current, documents: [...newDocuments, ...current.documents] }));
      setMessage(`${newDocuments.length} document${newDocuments.length === 1 ? "" : "s"} added to your vault.`);
      if (fileRef.current) fileRef.current.value = "";
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to add the selected documents.");
    } finally {
      if (fileRef.current) fileRef.current.value = "";
      setBusy(false);
    }
  };

  const previewDocument = async (document: BorrowerDocument) => {
    try {
      const blob = await readDocument(document.id);
      if (!blob) throw new Error("The original file is not available in this browser.");
      const url = URL.createObjectURL(blob);
      setPreview({ url, fileName: document.fileName, mimeType: document.mimeType });
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to preview this document.");
    }
  };

  const downloadDocument = async (document: BorrowerDocument) => {
    try {
      const blob = await readDocument(document.id);
      if (!blob) throw new Error("The original file is not available in this browser.");
      const url = URL.createObjectURL(blob);
      const anchor = window.document.createElement("a");
      anchor.href = url;
      anchor.download = document.fileName;
      anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to download this document.");
    }
  };

  useEffect(() => () => {
    if (preview?.url) URL.revokeObjectURL(preview.url);
  }, [preview?.url]);

  const remove = async (document: BorrowerDocument) => {
    try {
      await deleteDocument(document.id);
      update((current) => ({ ...current, documents: current.documents.filter((item) => item.id !== document.id) }));
      setMessage(`${document.fileName} removed.`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to remove this document.");
    }
  };

  const grouped = categories.map((item) => ({ ...item, docs: documents.filter((document) => document.category === item.value) }));

  return (
    <div className="space-y-7">
      <section><p className="text-[9px] font-bold uppercase tracking-[.18em] text-[#9A742F]">Business records</p><h1 className="mt-3 text-[28px] font-semibold tracking-[-1px]">Document vault</h1><p className="mt-2 text-[11px] text-[#788294]">Keep essential identity, business and financial files organised in one place.</p></section>
      <section className="grid gap-4 lg:grid-cols-[1fr_300px]">
        <div className="border border-[#E8E2D8] bg-white p-5 sm:p-7"><div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center bg-[#F4EFE3] text-[#98732D]"><FolderLock size={19}/></span><div><h2 className="text-[13px] font-semibold">Add business documents</h2><p className="mt-1 text-[9px] text-[#9299A5]">PDF, JPG or PNG · Up to 12 MB per file</p></div></div>
          <div className="mt-6 grid gap-3 sm:grid-cols-[220px_1fr]"><label className="text-[9px] font-semibold text-[#657084]">Document category<select value={category} onChange={(event) => setCategory(event.target.value as BorrowerDocument["category"])} className="mt-2 h-11 w-full border border-[#E8E2D8] bg-white px-3 text-[10px] outline-none focus:border-[#C5A65E]">{categories.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label><div className="flex items-end"><input ref={fileRef} type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" multiple onChange={(event) => void addFiles(event.target.files)} className="sr-only" id="borrower-doc-upload"/><label htmlFor="borrower-doc-upload" className="flex h-11 w-full cursor-pointer items-center justify-center gap-2 border border-dashed border-[#C9B782] bg-[#FBF8F1] text-[10px] font-bold text-[#81632B] hover:bg-[#F5F0E4]"><UploadCloud size={15}/> Choose files</label></div></div>
          {busy && <p className="mt-3 flex items-center gap-2 text-[9px] text-[#788294]"><LoaderCircle size={12} className="animate-spin"/> Adding files to your vault…</p>}
          {message && <p role="status" className="mt-4 border border-[#C9DDCF] bg-[#F1F7F2] p-3 text-[9px] text-[#276447]">{message}</p>}
          {error && <p role="alert" className="mt-4 border border-[#E8C9C3] bg-[#FFF5F2] p-3 text-[9px] text-[#9F3028]">{error}</p>}
        </div>
        <aside className="border border-[#E8E2D8] bg-[#101C32] p-5 text-white"><HardDrive size={20} className="text-[#D8BD7B]"/><h3 className="mt-4 text-[13px] font-semibold">Private browser storage</h3><p className="mt-2 text-[9px] leading-5 text-[#C5CBD5]">Your original files are kept in this browser on this device. They are not uploaded to the lender or transmitted to the backend.</p><div className="mt-5 border-t border-white/15 pt-4"><p className="text-[8px] uppercase tracking-wider text-[#AEB8C8]">Files in vault</p><p className="mt-1 text-[23px] font-semibold">{documents.length}</p></div></aside>
      </section>

      <section className="space-y-4">{grouped.map((group) => <article key={group.value} className="border border-[#E8E2D8] bg-white"><div className="flex items-center justify-between border-b border-[#EEEAE3] px-5 py-4"><div><h2 className="text-[11px] font-semibold">{group.label}</h2><p className="mt-1 text-[8px] text-[#9299A5]">{group.docs.length} file(s)</p></div><span className="grid h-8 w-8 place-items-center bg-[#F4EFE3] text-[#98732D]"><FileText size={15}/></span></div>
          {group.docs.length ? <div className="divide-y divide-[#F0ECE5]">{group.docs.map((document) => <div key={document.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4"><div className="flex min-w-0 items-center gap-3"><span className="grid h-9 w-9 shrink-0 place-items-center bg-[#F5F3EE] text-[#8A6929]">{document.mimeType.startsWith("image/") ? <FileImage size={16}/> : <FileText size={16}/>}</span><div className="min-w-0"><p className="truncate text-[10px] font-semibold">{document.fileName}</p><p className="mt-1 text-[8px] text-[#9299A5]">{readableSize(document.fileSize)} · Added {new Date(document.addedAt).toLocaleDateString("en-IN")}</p></div></div><div className="flex items-center gap-2"><span className="hidden items-center gap-1 text-[8px] font-semibold text-[#397653] sm:flex"><FileCheck2 size={12}/> Ready</span><button onClick={() => void previewDocument(document)} className="inline-flex items-center gap-1 border border-[#E8E2D8] px-3 py-2 text-[8px] font-semibold hover:border-[#C5A65E]"><Eye size={11}/> Preview</button><button onClick={() => void downloadDocument(document)} aria-label={`Download ${document.fileName}`} className="grid h-8 w-8 place-items-center border border-[#E8E2D8] text-[#788294] hover:border-[#C5A65E]" title="Download"><Download size={13}/></button><button onClick={() => void remove(document)} aria-label={`Remove ${document.fileName}`} className="grid h-8 w-8 place-items-center border border-[#E8E2D8] text-[#8991A0] hover:border-[#C88E85] hover:text-[#9F3028]"><Trash2 size={13}/></button></div></div>)}</div> : <div className="px-5 py-6 text-[9px] text-[#9299A5]">No {group.label.toLowerCase()} documents added yet.</div>}
        </article>)}</section>
      <p className="flex items-start gap-2 border-l-2 border-[#C5A65E] bg-[#F1EBDD] p-4 text-[9px] leading-5 text-[#776747]"><ShieldCheck size={13} className="mt-0.5 shrink-0"/>Documents in this vault are for your own organisation. A lender has not received or verified these files.</p>
      {preview && <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#0B162C]/80 p-3 sm:p-8" role="dialog" aria-modal="true" aria-label={`Preview ${preview.fileName}`}><div className="flex h-[min(88vh,900px)] w-full max-w-[1100px] flex-col overflow-hidden bg-white shadow-2xl"><div className="flex items-center justify-between border-b border-[#E8E2D8] px-4 py-3"><div className="min-w-0"><p className="truncate text-[11px] font-semibold">{preview.fileName}</p><p className="mt-1 text-[8px] text-[#9299A5]">Document preview</p></div><button onClick={() => setPreview(null)} className="grid h-9 w-9 shrink-0 place-items-center border border-[#E8E2D8] hover:bg-[#F4F1EB]" aria-label="Close preview"><X size={16}/></button></div><div className="min-h-0 flex-1 bg-[#F4F1EB]">{preview.mimeType.startsWith("image/") ? <div className="flex h-full items-center justify-center overflow-auto p-4"><Image src={preview.url} alt={preview.fileName} width={1200} height={900} unoptimized className="max-h-full max-w-full object-contain"/></div> : <iframe src={preview.url} title={preview.fileName} className="h-full w-full border-0"/>}</div></div></div>}
    </div>
  );
}
