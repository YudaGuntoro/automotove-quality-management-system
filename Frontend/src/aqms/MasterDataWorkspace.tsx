"use client";

import { apiDelete, apiGet, apiPost, apiPut } from "@/cmms/api";
import { useEffect, useMemo, useState } from "react";
import type { MasterDataItem, Site } from "./types";
import { ErrorCard, LoadingCard, PageHeader, StatusBadge } from "./ui";

const masterTypes = ["Product", "Customer", "Supplier", "Process", "Equipment", "Gauge", "Tooling", "Material", "Employee", "Defect", "Department"];
const blank = { type: "Product", code: "", name: "", description: "", status: "Active", siteId: 0, metadataJson: "{}" };
const field = "mt-1 h-11 w-full rounded-lg border border-gray-200 bg-transparent px-3 text-sm text-gray-800 outline-none focus:border-brand-500 dark:border-gray-700 dark:text-gray-100";

export default function MasterDataWorkspace() {
  const [items, setItems] = useState<MasterDataItem[]>([]);
  const [sites, setSites] = useState<Site[]>([]);
  const [type, setType] = useState("Product");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState<MasterDataItem | null>(null);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(blank);

  async function load() {
    setLoading(true);
    try {
      const [data, siteData] = await Promise.all([apiGet<MasterDataItem[]>("/api/master-data"), apiGet<Site[]>("/api/sites")]);
      setItems(data); setSites(siteData);
    } catch (e) { setError(e instanceof Error ? e.message : "Failed to load master data."); }
    finally { setLoading(false); }
  }
  useEffect(() => { void load(); }, []);

  const visible = useMemo(() => items.filter((item) => item.type === type && `${item.code} ${item.name} ${item.description}`.toLowerCase().includes(search.toLowerCase())), [items, type, search]);

  function create() { setEditing(null); setForm({ ...blank, type, siteId: sites[0]?.id || 0 }); setOpen(true); setError(""); }
  function edit(item: MasterDataItem) {
    setEditing(item); setForm({ type: item.type, code: item.code, name: item.name, description: item.description, status: item.status, siteId: item.siteId || 0, metadataJson: item.metadataJson }); setOpen(true); setError("");
  }
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    try {
      JSON.parse(form.metadataJson || "{}");
      const payload = { ...form, siteId: form.siteId || null };
      if (editing) await apiPut(`/api/master-data/${editing.id}`, payload); else await apiPost("/api/master-data", payload);
      setOpen(false); await load();
    } catch (err) { setError(err instanceof Error ? err.message : "Save failed."); }
  }
  async function remove() {
    if (!editing || !window.confirm(`Delete ${editing.code}?`)) return;
    try { await apiDelete(`/api/master-data/${editing.id}`); setOpen(false); await load(); } catch (e) { setError(e instanceof Error ? e.message : "Delete failed."); }
  }

  return (
    <>
      <PageHeader eyebrow="Shared Foundation" title="Master Data Management" description="Single source of truth for products, customers, suppliers, processes, equipment, gauges, tooling, materials, employees, defects, and departments." action={<button onClick={create} className="rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-bold text-white">+ New master</button>} />
      {error && <div className="mb-4"><ErrorCard message={error} /></div>}
      <div className="mb-5 rounded-2xl border border-gray-200 bg-white p-4 shadow-theme-sm dark:border-gray-800 dark:bg-white/[0.03]">
        <div className="flex flex-wrap gap-2">{masterTypes.map((item) => <button key={item} onClick={() => setType(item)} className={`rounded-lg px-3 py-2 text-xs font-bold ${type === item ? "bg-brand-500 text-white" : "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300"}`}>{item}</button>)}</div>
        <input className={`${field} mt-4 max-w-md`} placeholder={`Search ${type.toLowerCase()}…`} value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>
      {loading ? <LoadingCard /> : (
        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-theme-sm dark:border-gray-800 dark:bg-white/[0.03]">
          <div className="overflow-x-auto"><table className="min-w-full text-left text-sm">
            <thead className="bg-gray-50 text-xs uppercase text-gray-500 dark:bg-gray-900 dark:text-gray-400"><tr><th className="px-5 py-4">Code</th><th className="px-5 py-4">Name</th><th className="px-5 py-4">Description</th><th className="px-5 py-4">Site</th><th className="px-5 py-4">Status</th></tr></thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">{visible.map((item) => <tr key={item.id} onClick={() => edit(item)} className="cursor-pointer text-gray-700 hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-white/[0.03]"><td className="px-5 py-4 font-bold text-brand-500">{item.code}</td><td className="px-5 py-4 font-semibold text-gray-900 dark:text-white">{item.name}</td><td className="max-w-lg px-5 py-4 text-gray-500 dark:text-gray-400">{item.description}</td><td className="px-5 py-4">{item.site?.code || "Global"}</td><td className="px-5 py-4"><StatusBadge value={item.status} /></td></tr>)}</tbody>
          </table></div>
          {!visible.length && <div className="p-10 text-center text-sm text-gray-400">No {type.toLowerCase()} master data found.</div>}
        </div>
      )}
      {open && (
        <div className="fixed inset-0 z-[100000] flex items-center justify-center bg-gray-950/70 p-4 backdrop-blur-sm">
          <form onSubmit={(e) => void submit(e)} className="w-full max-w-3xl rounded-2xl border border-gray-200 bg-white p-6 shadow-theme-xl dark:border-gray-800 dark:bg-gray-900">
            <div className="mb-5 flex items-center justify-between"><h2 className="text-lg font-bold text-gray-900 dark:text-white">{editing ? `Edit ${editing.code}` : `New ${type}`}</h2><button type="button" onClick={() => setOpen(false)} className="text-gray-400">Close</button></div>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="text-xs font-bold text-gray-500">Type<select className={field} value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>{masterTypes.map((x) => <option key={x}>{x}</option>)}</select></label>
              <label className="text-xs font-bold text-gray-500">Code *<input required className={field} value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} /></label>
              <label className="text-xs font-bold text-gray-500 sm:col-span-2">Name *<input required className={field} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
              <label className="text-xs font-bold text-gray-500 sm:col-span-2">Description<textarea className={`${field} min-h-20 py-3`} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></label>
              <label className="text-xs font-bold text-gray-500">Site<select className={field} value={form.siteId} onChange={(e) => setForm({ ...form, siteId: Number(e.target.value) })}><option value={0}>Global / all sites</option>{sites.map((x) => <option key={x.id} value={x.id}>{x.code} — {x.name}</option>)}</select></label>
              <label className="text-xs font-bold text-gray-500">Status<select className={field} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}><option>Active</option><option>Inactive</option><option>Blocked</option></select></label>
              <label className="text-xs font-bold text-gray-500 sm:col-span-2">Additional attributes (JSON)<textarea className={`${field} min-h-32 py-3 font-mono`} value={form.metadataJson} onChange={(e) => setForm({ ...form, metadataJson: e.target.value })} /></label>
            </div>
            <div className="mt-6 flex justify-between"><div>{editing && <button type="button" onClick={() => void remove()} className="rounded-lg px-4 py-2 text-sm font-bold text-error-600">Delete</button>}</div><div className="flex gap-2"><button type="button" onClick={() => setOpen(false)} className="rounded-lg border border-gray-200 px-4 py-2 text-sm dark:border-gray-700">Cancel</button><button className="rounded-lg bg-brand-500 px-5 py-2 text-sm font-bold text-white">Save</button></div></div>
          </form>
        </div>
      )}
    </>
  );
}
