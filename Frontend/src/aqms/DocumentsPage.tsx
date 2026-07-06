"use client";

import { apiGet } from "@/cmms/api";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import type { ApiDocument } from "./types";
import { ErrorCard, LoadingCard, PageHeader, StatusBadge } from "./ui";

const levels = ["All", "L1", "SOP", "WI", "FRM", "TOOL", "DIG"];

export default function DocumentsPage() {
  const searchParams = useSearchParams();
  const [documents, setDocuments] = useState<ApiDocument[]>([]);
  const [level, setLevel] = useState(() => searchParams.get("level") || "All");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    setLoading(true);
    apiGet<ApiDocument[]>(`/api/documents${level === "All" ? "" : `?level=${level}`}`)
      .then(setDocuments).catch((e) => setError(e instanceof Error ? e.message : "Failed to load documents")).finally(() => setLoading(false));
  }, [level]);

  useEffect(() => {
    setLevel(searchParams.get("level") || "All");
  }, [searchParams]);

  const filtered = useMemo(() => documents.filter((x) => `${x.code} ${x.title} ${x.isoClauses} ${x.iatfClauses}`.toLowerCase().includes(query.toLowerCase())), [documents, query]);

  return (
    <>
      <PageHeader eyebrow="Documented Information" title="AQMS Document Library" description="Controlled, revision-traceable manuals, SOPs, work instructions, forms, core tools, and digital manufacturing standards." />
      <div className="mb-5 rounded-2xl border border-gray-200 bg-white p-4 shadow-theme-sm dark:border-gray-800 dark:bg-white/[0.03]">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-2">
            {levels.map((item) => <button key={item} onClick={() => setLevel(item)} className={`rounded-lg px-3 py-2 text-xs font-bold ${level === item ? "bg-brand-500 text-white" : "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300"}`}>{item}</button>)}
          </div>
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search code, title, or clause…" className="h-10 w-full rounded-lg border border-gray-200 bg-transparent px-3 text-sm outline-none focus:border-brand-500 dark:border-gray-700 lg:w-80" />
        </div>
      </div>
      {error ? <ErrorCard message={error} /> : loading ? <LoadingCard /> : (
        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-theme-sm dark:border-gray-800 dark:bg-white/[0.03]">
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500 dark:bg-gray-900"><tr><th className="px-5 py-4">Document</th><th className="px-5 py-4">Owner</th><th className="px-5 py-4">ISO / IATF clause</th><th className="px-5 py-4">Rev</th><th className="px-5 py-4">Status</th></tr></thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {filtered.map((doc) => (
                  <tr key={doc.id} className="hover:bg-gray-50/70 dark:hover:bg-white/[0.02]">
                    <td className="px-5 py-4"><Link className="font-bold text-brand-600 hover:underline" href={`/documents/${doc.id}`}>{doc.code}</Link><p className="mt-1 font-semibold text-gray-800 dark:text-white">{doc.title}</p><p className="mt-1 text-xs text-gray-400">{doc.category}</p></td>
                    <td className="px-5 py-4 text-gray-600 dark:text-gray-300">{doc.processOwner}</td>
                    <td className="max-w-sm px-5 py-4 text-xs text-gray-500"><b>ISO:</b> {doc.isoClauses}<br /><b>IATF:</b> {doc.iatfClauses}</td>
                    <td className="px-5 py-4 font-semibold">{doc.revision}</td>
                    <td className="px-5 py-4"><StatusBadge value={doc.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="border-t border-gray-100 px-5 py-3 text-xs text-gray-400 dark:border-gray-800">{filtered.length} controlled documents shown</div>
        </div>
      )}
    </>
  );
}
