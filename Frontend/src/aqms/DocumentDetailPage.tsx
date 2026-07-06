"use client";

import { apiGet, apiPut } from "@/cmms/api";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import type { ApiDocument } from "./types";
import { ErrorCard, LoadingCard, StatusBadge } from "./ui";

type Content = Record<string, unknown>;

const sectionLabels: Record<string, string> = {
  purpose: "1. Purpose", scope: "2. Scope", definitions: "3. Definitions", responsibilities: "4. Responsibilities",
  procedure: "5. Procedure", flowchart: "6. Flowchart", inputs: "7. Input", outputs: "8. Output", kpis: "9. KPI",
  risks: "10. Risk & Controls", relatedDocuments: "11. Related Documents", forms: "12. Forms", records: "13. Records",
  revisionHistory: "14. Revision History", clauseCrossReference: "15. Related Clauses", applicability: "Applicability",
  caseStudy: "Automotive Case Study", filledSample: "Filled Sample Record"
};

function RenderValue({ value }: { value: unknown }) {
  if (typeof value === "string") return <p className="whitespace-pre-wrap leading-7 text-gray-700 dark:text-gray-300">{value}</p>;
  if (Array.isArray(value)) {
    if (value.every((item) => typeof item === "string")) return <ul className="list-disc space-y-2 pl-5 text-gray-700 dark:text-gray-300">{value.map((item, i) => <li key={i}>{item}</li>)}</ul>;
    return (
      <div className="overflow-x-auto"><table className="min-w-full border-collapse text-sm"><tbody>
        {value.map((item, index) => <tr key={index} className="border-b border-gray-100 align-top dark:border-gray-800">
          <td className="w-12 py-3 pr-3 font-bold text-brand-500">{index + 1}</td>
          <td className="py-3"><RenderValue value={item} /></td>
        </tr>)}
      </tbody></table></div>
    );
  }
  if (value && typeof value === "object") return (
    <dl className="grid gap-3 sm:grid-cols-2">
      {Object.entries(value as Record<string, unknown>).map(([key, item]) => (
        <div key={key} className="rounded-lg bg-gray-50 p-3 dark:bg-gray-900">
          <dt className="mb-1 text-xs font-bold uppercase tracking-wide text-gray-400">{key.replace(/([A-Z])/g, " $1")}</dt>
          <dd className="text-sm"><RenderValue value={item} /></dd>
        </div>
      ))}
    </dl>
  );
  return <span>{String(value ?? "")}</span>;
}

export default function DocumentDetailPage({ id }: { id: number }) {
  const [document, setDocument] = useState<ApiDocument | null>(null);
  const [rawContent, setRawContent] = useState("");
  const [editMode, setEditMode] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const articleRef = useRef<HTMLElement>(null);
  const content = useMemo<Content>(() => { try { return JSON.parse(rawContent || "{}"); } catch { return {}; } }, [rawContent]);

  useEffect(() => {
    apiGet<ApiDocument>(`/api/documents/${id}`).then((value) => { setDocument(value); setRawContent(value.contentJson); }).catch((e) => setError(e instanceof Error ? e.message : "Failed to load document"));
  }, [id]);

  async function save() {
    if (!document) return;
    try { JSON.parse(rawContent); } catch { setError("Content JSON is not valid."); return; }
    setSaving(true); setError(""); setMessage("");
    try {
      const nextRevision = document.revision === "00" ? "01" : document.revision;
      const updated = await apiPut<ApiDocument>(`/api/documents/${id}`, {
        title: document.title, category: document.category, processOwner: document.processOwner, status: document.status,
        revision: nextRevision, isoClauses: document.isoClauses, iatfClauses: document.iatfClauses,
        otherStandards: document.otherStandards, contentJson: rawContent
      });
      setDocument(updated); setEditMode(false); setMessage("Document saved with revision trace.");
    } catch (e) { setError(e instanceof Error ? e.message : "Save failed"); } finally { setSaving(false); }
  }

  function downloadWord() {
    const body = articleRef.current?.outerHTML;
    if (!body || !document) return;
    const html = `<!doctype html><html><head><meta charset="utf-8"><style>body{font-family:Arial,sans-serif;color:#1f2937;margin:32px}header{border-bottom:4px solid #465fff}h1{font-size:28px}h2{font-size:18px;border-bottom:1px solid #ddd;padding-bottom:6px;margin-top:24px}section{margin-bottom:24px}table{border-collapse:collapse;width:100%}td,th{border:1px solid #ddd;padding:8px;vertical-align:top}footer{margin-top:30px;border-top:1px solid #ddd;padding-top:12px;font-size:11px}</style></head><body>${body}</body></html>`;
    const url = URL.createObjectURL(new Blob([html], { type: "application/msword" }));
    const anchor = window.document.createElement("a");
    anchor.href = url; anchor.download = `${document.code}-${document.revision}.doc`; anchor.click();
    URL.revokeObjectURL(url);
  }

  if (error && !document) return <ErrorCard message={error} />;
  if (!document) return <LoadingCard />;
  return (
    <div className="print:bg-white">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href="/documents" className="text-sm font-semibold text-brand-500 hover:underline">← Document library</Link>
        <div className="flex gap-2">
          <button onClick={() => window.print()} className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-semibold dark:border-gray-700">Print / PDF</button>
          <button onClick={downloadWord} className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-semibold dark:border-gray-700">Word (.doc)</button>
          <button onClick={() => setEditMode((x) => !x)} className="rounded-lg bg-gray-800 px-4 py-2 text-sm font-semibold text-white dark:bg-white dark:text-gray-900">{editMode ? "Preview" : "Edit content"}</button>
        </div>
      </div>
      {message && <div className="mb-4 rounded-lg bg-success-50 p-3 text-sm text-success-700 print:hidden">{message}</div>}
      {error && <div className="mb-4"><ErrorCard message={error} /></div>}

      <article ref={articleRef} className="mx-auto max-w-5xl rounded-sm border border-gray-200 bg-white shadow-theme-sm dark:border-gray-800 dark:bg-gray-950 print:border-0 print:shadow-none">
        <header className="border-b-4 border-brand-500 p-6 sm:p-8">
          <div className="flex items-start justify-between gap-6">
            <div><p className="text-xs font-bold uppercase tracking-[.2em] text-brand-500">Nusakarya Automotive Quality Management System</p><h1 className="mt-3 text-3xl font-bold text-gray-900 dark:text-white">{document.title}</h1><p className="mt-2 text-sm text-gray-500">{document.category}</p></div>
            <StatusBadge value={document.status} />
          </div>
          <div className="mt-6 grid grid-cols-2 gap-3 border-t border-gray-100 pt-4 text-xs sm:grid-cols-4 dark:border-gray-800">
            <div><b>Document No.</b><br />{document.code}</div><div><b>Revision</b><br />{document.revision}</div><div><b>Effective</b><br />{new Date(document.effectiveDate).toLocaleDateString()}</div><div><b>Process Owner</b><br />{document.processOwner}</div>
          </div>
        </header>

        {editMode ? (
          <div className="p-6 sm:p-8">
            <p className="mb-3 text-sm text-gray-500">Editable structured source. Keep valid JSON; each key maps to the Microsoft Word-style section preview.</p>
            <textarea className="min-h-[650px] w-full rounded-xl border border-gray-200 bg-gray-50 p-4 font-mono text-xs leading-6 outline-none focus:border-brand-500 dark:border-gray-700 dark:bg-gray-900" value={rawContent} onChange={(e) => setRawContent(e.target.value)} />
            <button disabled={saving} onClick={() => void save()} className="mt-4 rounded-lg bg-brand-500 px-5 py-2.5 text-sm font-bold text-white disabled:opacity-60">{saving ? "Saving…" : "Save controlled revision"}</button>
          </div>
        ) : (
          <div className="p-6 sm:p-8">
            {Object.entries(sectionLabels).filter(([key]) => key in content).map(([key, label]) => (
              <section key={key} className="mb-8 break-inside-avoid">
                <h2 className="mb-3 border-b border-gray-200 pb-2 text-lg font-bold text-gray-900 dark:border-gray-800 dark:text-white">{label}</h2>
                <RenderValue value={content[key]} />
              </section>
            ))}
          </div>
        )}
        <footer className="border-t border-gray-200 bg-gray-50 p-5 text-xs text-gray-500 dark:border-gray-800 dark:bg-gray-900">
          <div className="grid gap-3 sm:grid-cols-3"><div><b>ISO 9001:</b> {document.isoClauses}</div><div><b>IATF 16949:</b> {document.iatfClauses}</div><div><b>Other:</b> {document.otherStandards}</div></div>
          <p className="mt-4">Uncontrolled when printed unless stamped by Document Control.</p>
        </footer>
      </article>
    </div>
  );
}
