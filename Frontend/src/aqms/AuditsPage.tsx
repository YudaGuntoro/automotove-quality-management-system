"use client";

import { apiGet } from "@/cmms/api";
import { useEffect, useState } from "react";
import type { Audit } from "./types";
import { ErrorCard, LoadingCard, PageHeader, StatusBadge } from "./ui";

export default function AuditsPage() {
  const [items, setItems] = useState<Audit[]>([]);
  const [error, setError] = useState("");
  useEffect(() => { apiGet<Audit[]>("/api/audits").then(setItems).catch((e) => setError(e instanceof Error ? e.message : "Failed to load audits")); }, []);
  return (
    <>
      <PageHeader eyebrow="Assurance" title="Audit Programme" description="Risk-based system, manufacturing process, product, VDA 6.3, CQI, 5S, and layered process audits." />
      {error ? <ErrorCard message={error} /> : !items.length ? <LoadingCard /> : (
        <div className="grid gap-4 md:grid-cols-2">
          {items.map((audit) => <article key={audit.id} className="rounded-2xl border border-gray-200 bg-white p-5 shadow-theme-sm dark:border-gray-800 dark:bg-white/[0.03]">
            <div className="flex items-start justify-between gap-3"><div><p className="text-xs font-bold text-brand-500">{audit.auditNumber}</p><h2 className="mt-1 text-lg font-bold text-gray-900 dark:text-white">{audit.auditType}</h2></div><StatusBadge value={audit.status} /></div>
            <div className="mt-5 grid grid-cols-2 gap-4 text-sm text-gray-800 dark:text-gray-200"><div><p className="text-xs text-gray-500 dark:text-gray-400">Area</p><b>{audit.area}</b></div><div><p className="text-xs text-gray-500 dark:text-gray-400">Standard</p><b>{audit.standard}</b></div><div><p className="text-xs text-gray-500 dark:text-gray-400">Auditor</p><b>{audit.auditor}</b></div><div><p className="text-xs text-gray-500 dark:text-gray-400">Schedule / Score</p><b>{new Date(audit.plannedDate).toLocaleDateString()} {audit.score ? `· ${audit.score}%` : ""}</b></div></div>
          </article>)}
        </div>
      )}
    </>
  );
}
