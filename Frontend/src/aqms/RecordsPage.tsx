"use client";

import { apiGet, apiPost } from "@/cmms/api";
import { useEffect, useState } from "react";
import type { QualityRecord } from "./types";
import { ErrorCard, LoadingCard, PageHeader, StatusBadge } from "./ui";

const recordTypes = ["NCR", "CAR", "CAPA", "Customer Complaint", "8D", "Inspection", "Supplier Audit", "Maintenance", "Training", "Kaizen"];

export default function RecordsPage() {
  const [records, setRecords] = useState<QualityRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ recordType: "NCR", title: "", department: "Quality", status: "Open", priority: "High", owner: "", customerOrSupplier: "", product: "", lotNumber: "", detailsJson: "{}" });

  function load() { setLoading(true); apiGet<QualityRecord[]>("/api/records").then(setRecords).catch((e) => setError(e instanceof Error ? e.message : "Failed to load records")).finally(() => setLoading(false)); }
  useEffect(load, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setError("");
    try {
      await apiPost("/api/records", { ...form, occurredAt: new Date().toISOString(), dueAt: new Date(Date.now() + 7 * 86400000).toISOString() });
      setShowForm(false); setForm({ ...form, title: "", owner: "", customerOrSupplier: "", product: "", lotNumber: "", detailsJson: "{}" }); load();
    } catch (err) { setError(err instanceof Error ? err.message : "Create failed"); }
  }

  return (
    <>
      <PageHeader eyebrow="Operational Quality" title="Quality Records & Action Control" description="One traceable workflow for inspection records, customer complaints, NCR, CAR, CAPA, 8D, supplier findings, maintenance, training, and Kaizen." action={<button onClick={() => setShowForm(true)} className="rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-bold text-white">+ New record</button>} />
      {error && <div className="mb-4"><ErrorCard message={error} /></div>}
      {showForm && (
        <form onSubmit={(e) => void submit(e)} className="mb-6 rounded-2xl border border-gray-200 bg-white p-5 shadow-theme-sm dark:border-gray-800 dark:bg-gray-900">
          <div className="mb-4 flex items-center justify-between"><h2 className="font-bold">Create controlled record</h2><button type="button" onClick={() => setShowForm(false)} className="text-gray-400">Close</button></div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <label className="text-xs font-bold text-gray-500">Type<select value={form.recordType} onChange={(e) => setForm({ ...form, recordType: e.target.value })} className="mt-1 h-11 w-full rounded-lg border border-gray-200 bg-transparent px-3 text-sm dark:border-gray-700">{recordTypes.map((x) => <option key={x}>{x}</option>)}</select></label>
            <label className="text-xs font-bold text-gray-500 sm:col-span-2">Title<input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="mt-1 h-11 w-full rounded-lg border border-gray-200 bg-transparent px-3 text-sm dark:border-gray-700" /></label>
            <label className="text-xs font-bold text-gray-500">Owner<input required value={form.owner} onChange={(e) => setForm({ ...form, owner: e.target.value })} className="mt-1 h-11 w-full rounded-lg border border-gray-200 bg-transparent px-3 text-sm dark:border-gray-700" /></label>
            <label className="text-xs font-bold text-gray-500">Department<input value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} className="mt-1 h-11 w-full rounded-lg border border-gray-200 bg-transparent px-3 text-sm dark:border-gray-700" /></label>
            <label className="text-xs font-bold text-gray-500">Priority<select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} className="mt-1 h-11 w-full rounded-lg border border-gray-200 bg-transparent px-3 text-sm dark:border-gray-700"><option>Critical</option><option>High</option><option>Medium</option><option>Low</option></select></label>
            <label className="text-xs font-bold text-gray-500">Product<input value={form.product} onChange={(e) => setForm({ ...form, product: e.target.value })} className="mt-1 h-11 w-full rounded-lg border border-gray-200 bg-transparent px-3 text-sm dark:border-gray-700" /></label>
            <label className="text-xs font-bold text-gray-500">Lot / Serial<input value={form.lotNumber} onChange={(e) => setForm({ ...form, lotNumber: e.target.value })} className="mt-1 h-11 w-full rounded-lg border border-gray-200 bg-transparent px-3 text-sm dark:border-gray-700" /></label>
          </div>
          <button className="mt-5 rounded-lg bg-brand-500 px-5 py-2.5 text-sm font-bold text-white">Create & assign</button>
        </form>
      )}
      {loading ? <LoadingCard /> : (
        <div className="grid gap-4">
          {records.map((record) => (
            <article key={record.id} className="rounded-2xl border border-gray-200 bg-white p-5 shadow-theme-sm dark:border-gray-800 dark:bg-white/[0.03]">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                <div><div className="flex flex-wrap items-center gap-2"><span className="text-xs font-bold text-brand-500">{record.recordNumber}</span><StatusBadge value={record.priority} /><StatusBadge value={record.status} /></div><h2 className="mt-2 font-bold text-gray-900 dark:text-white">{record.title}</h2><p className="mt-2 text-sm text-gray-500">{record.product}{record.lotNumber ? ` · Lot ${record.lotNumber}` : ""}{record.customerOrSupplier ? ` · ${record.customerOrSupplier}` : ""}</p></div>
                <div className="text-left text-xs text-gray-400 sm:text-right"><b className="text-gray-600 dark:text-gray-300">{record.owner}</b><br />{record.department}<br />{new Date(record.occurredAt).toLocaleDateString()}</div>
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
