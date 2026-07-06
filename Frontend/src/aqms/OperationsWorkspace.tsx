"use client";

import { apiBlob, apiDelete, apiGet, apiPost, apiPostForm, apiPut } from "@/cmms/api";
import { useCallback, useEffect, useMemo, useState } from "react";
import { moduleFields } from "./module-config";
import type { ModuleDefinition, OperationalAttachment, OperationalRecord, RecordApproval, Site } from "./types";
import { ErrorCard, LoadingCard, PageHeader, StatusBadge } from "./ui";

type FormState = {
  title: string;
  siteId: number;
  status: string;
  priority: string;
  owner: string;
  department: string;
  reference: string;
  product: string;
  lotNumber: string;
  occurredAt: string;
  dueAt: string;
};

const emptyForm: FormState = {
  title: "", siteId: 0, status: "", priority: "Medium", owner: "", department: "",
  reference: "", product: "", lotNumber: "", occurredAt: new Date().toISOString().slice(0, 10), dueAt: "",
};

function parseData(value: string) {
  try { return JSON.parse(value || "{}") as Record<string, unknown>; } catch { return {}; }
}

function inputClass() {
  return "mt-1 h-11 w-full rounded-lg border border-gray-200 bg-transparent px-3 text-sm text-gray-800 outline-none focus:border-brand-500 dark:border-gray-700 dark:text-gray-100";
}

export default function OperationsWorkspace({ moduleCode }: { moduleCode: string }) {
  const [definition, setDefinition] = useState<ModuleDefinition | null>(null);
  const [records, setRecords] = useState<OperationalRecord[]>([]);
  const [sites, setSites] = useState<Site[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<OperationalRecord | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [details, setDetails] = useState<Record<string, unknown>>({});
  const [saving, setSaving] = useState(false);
  const [attachments, setAttachments] = useState<OperationalAttachment[]>([]);
  const [approvals, setApprovals] = useState<RecordApproval[]>([]);
  const [uploading, setUploading] = useState(false);

  const fields = moduleFields[moduleCode] || [];

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const [modules, operationData, siteData] = await Promise.all([
        apiGet<ModuleDefinition[]>("/api/modules"),
        apiGet<OperationalRecord[]>(`/api/operations?module=${encodeURIComponent(moduleCode)}`),
        apiGet<Site[]>("/api/sites"),
      ]);
      const found = modules.find((item) => item.code === moduleCode) || null;
      setDefinition(found); setRecords(operationData); setSites(siteData.filter((x) => x.isActive));
      if (!found) setError("Operational module not found.");
    } catch (e) { setError(e instanceof Error ? e.message : "Failed to load operational module."); }
    finally { setLoading(false); }
  }, [moduleCode]);

  useEffect(() => { void load(); }, [load]);

  const visible = useMemo(() => records.filter((item) => {
    const matchesStatus = !statusFilter || item.status === statusFilter;
    const haystack = `${item.recordNumber} ${item.title} ${item.product} ${item.lotNumber} ${item.owner} ${item.reference}`.toLowerCase();
    return matchesStatus && haystack.includes(search.toLowerCase());
  }), [records, search, statusFilter]);

  const overdue = records.filter((x) => x.dueAt && new Date(x.dueAt) < new Date() && !x.closedAt).length;
  const critical = records.filter((x) => x.priority === "Critical" && !x.closedAt).length;

  function openCreate() {
    if (!definition) return;
    setEditing(null);
    setForm({ ...emptyForm, siteId: sites[0]?.id || 0, status: definition.statuses[0] });
    setDetails(Object.fromEntries(fields.map((field) => [field.key, field.type === "boolean" ? false : ""])));
    setEditorOpen(true); setError(""); setMessage("");
  }

  async function loadEvidence(recordId: number) {
    const [files, decisions] = await Promise.all([
      apiGet<OperationalAttachment[]>(`/api/operations/${recordId}/attachments`),
      apiGet<RecordApproval[]>(`/api/operations/${recordId}/approvals`),
    ]);
    setAttachments(files); setApprovals(decisions);
  }

  async function openEdit(record: OperationalRecord) {
    setEditing(record);
    setForm({
      title: record.title, siteId: record.siteId, status: record.status, priority: record.priority,
      owner: record.owner, department: record.department, reference: record.reference, product: record.product,
      lotNumber: record.lotNumber, occurredAt: record.occurredAt.slice(0, 10), dueAt: record.dueAt?.slice(0, 10) || "",
    });
    setDetails(parseData(record.dataJson)); setAttachments([]); setApprovals([]); setEditorOpen(true); setError(""); setMessage("");
    try { await loadEvidence(record.id); } catch (e) { setError(e instanceof Error ? e.message : "Failed to load evidence."); }
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!definition) return;
    setSaving(true); setError("");
    const payload = {
      module: moduleCode, ...form,
      occurredAt: new Date(`${form.occurredAt}T00:00:00`).toISOString(),
      dueAt: form.dueAt ? new Date(`${form.dueAt}T23:59:59`).toISOString() : null,
      dataJson: JSON.stringify(details),
    };
    try {
      if (editing) await apiPut(`/api/operations/${editing.id}`, payload);
      else await apiPost("/api/operations", payload);
      setEditorOpen(false); setMessage(editing ? "Record updated successfully." : "Record created successfully."); await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Failed to save record."); }
    finally { setSaving(false); }
  }

  async function remove() {
    if (!editing || !window.confirm(`Delete ${editing.recordNumber}?`)) return;
    try { await apiDelete(`/api/operations/${editing.id}`); setEditorOpen(false); setMessage("Record deleted."); await load(); }
    catch (e) { setError(e instanceof Error ? e.message : "Delete failed."); }
  }

  async function upload(file?: File) {
    if (!editing || !file) return;
    setUploading(true); setError("");
    try {
      const body = new FormData(); body.append("file", file);
      await apiPostForm(`/api/operations/${editing.id}/attachments`, body);
      await loadEvidence(editing.id);
    } catch (e) { setError(e instanceof Error ? e.message : "Upload failed."); }
    finally { setUploading(false); }
  }

  async function downloadFile(file: OperationalAttachment) {
    if (!editing) return;
    try {
      const blob = await apiBlob(`/api/operations/${editing.id}/attachments/${file.id}/download`);
      const url = URL.createObjectURL(blob); const anchor = window.document.createElement("a");
      anchor.href = url; anchor.download = file.fileName; anchor.click(); URL.revokeObjectURL(url);
    } catch (e) { setError(e instanceof Error ? e.message : "Download failed."); }
  }

  async function decide(decision: "Approved" | "Rejected") {
    if (!editing) return;
    const comments = window.prompt(`${decision} comments:`) ?? "";
    try {
      await apiPost(`/api/operations/${editing.id}/approvals`, { stage: "Process Owner Review", decision, comments });
      await loadEvidence(editing.id);
    } catch (e) { setError(e instanceof Error ? e.message : "Approval failed."); }
  }

  if (loading && !definition) return <LoadingCard />;
  if (error && !definition) return <ErrorCard message={error} />;
  if (!definition) return null;

  return (
    <>
      <PageHeader
        eyebrow={`${definition.group} · Operational Module`}
        title={definition.name}
        description={definition.description}
        action={<button onClick={openCreate} className="rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-bold text-white shadow-theme-sm hover:bg-brand-600">+ New {definition.prefix}</button>}
      />
      {message && <div className="mb-4 rounded-xl border border-success-200 bg-success-50 px-4 py-3 text-sm text-success-700 dark:border-success-500/30 dark:bg-success-500/10 dark:text-success-400">{message}</div>}
      {error && <div className="mb-4"><ErrorCard message={error} /></div>}

      <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          ["Total Records", records.length, "text-brand-600"],
          ["Active / Open", records.filter((x) => !x.closedAt).length, "text-blue-light-600"],
          ["Overdue", overdue, overdue ? "text-error-600" : "text-success-600"],
          ["Critical", critical, critical ? "text-error-600" : "text-success-600"],
        ].map(([label, value, tone]) => (
          <div key={String(label)} className="rounded-2xl border border-gray-200 bg-white p-5 shadow-theme-sm dark:border-gray-800 dark:bg-white/[0.03]">
            <p className="text-xs font-bold uppercase tracking-wide text-gray-400">{label}</p>
            <p className={`mt-2 text-3xl font-bold ${tone}`}>{value}</p>
          </div>
        ))}
      </div>

      <div className="mb-4 flex flex-col gap-3 rounded-2xl border border-gray-200 bg-white p-4 shadow-theme-sm dark:border-gray-800 dark:bg-white/[0.03] sm:flex-row">
        <input className={`${inputClass()} mt-0 sm:max-w-md`} placeholder="Search number, title, product, lot, owner…" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select className={`${inputClass()} mt-0 sm:max-w-56`} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">All statuses</option>{definition.statuses.map((status) => <option key={status}>{status}</option>)}
        </select>
      </div>

      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-theme-sm dark:border-gray-800 dark:bg-white/[0.03]">
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500 dark:bg-gray-900 dark:text-gray-400">
              <tr><th className="px-5 py-4">Record</th><th className="px-5 py-4">Product / Reference</th><th className="px-5 py-4">Owner</th><th className="px-5 py-4">Due</th><th className="px-5 py-4">Status</th></tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {visible.map((record) => (
                <tr key={record.id} onClick={() => openEdit(record)} className="cursor-pointer text-gray-700 hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-white/[0.03]">
                  <td className="px-5 py-4"><p className="font-bold text-brand-500">{record.recordNumber}</p><p className="mt-1 font-semibold text-gray-900 dark:text-white">{record.title}</p><p className="mt-1 text-xs text-gray-400">{record.site?.code} · v{record.version}</p></td>
                  <td className="px-5 py-4"><p className="font-medium">{record.product || "—"}</p><p className="text-xs text-gray-400">{record.reference || record.lotNumber || "No reference"}</p></td>
                  <td className="px-5 py-4"><p>{record.owner || "Unassigned"}</p><p className="text-xs text-gray-400">{record.department}</p></td>
                  <td className="px-5 py-4">{record.dueAt ? new Date(record.dueAt).toLocaleDateString() : "—"}{record.dueAt && new Date(record.dueAt) < new Date() && !record.closedAt ? <p className="text-xs font-bold text-error-500">Overdue</p> : null}</td>
                  <td className="px-5 py-4"><StatusBadge value={record.status} /><p className="mt-2 text-xs text-gray-400">{record.priority}</p></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!visible.length && <div className="p-10 text-center text-sm text-gray-400">No records found for this module.</div>}
      </div>

      {editorOpen && (
        <div className="fixed inset-0 z-[100000] flex items-center justify-center bg-gray-950/70 p-4 backdrop-blur-sm">
          <form onSubmit={(e) => void submit(e)} className="max-h-[94vh] w-full max-w-5xl overflow-y-auto rounded-2xl border border-gray-200 bg-white shadow-theme-xl dark:border-gray-800 dark:bg-gray-900">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-gray-200 bg-white px-6 py-4 dark:border-gray-800 dark:bg-gray-900">
              <div><p className="text-xs font-bold text-brand-500">{editing?.recordNumber || `NEW ${definition.prefix}`}</p><h2 className="text-lg font-bold text-gray-900 dark:text-white">{editing ? "Edit operational record" : `Create ${definition.name}`}</h2></div>
              <button type="button" onClick={() => setEditorOpen(false)} className="rounded-lg px-3 py-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800">Close</button>
            </div>
            <div className="p-6">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <label className="text-xs font-bold text-gray-500 sm:col-span-2">Title *<input required className={inputClass()} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></label>
                <label className="text-xs font-bold text-gray-500">Site *<select required className={inputClass()} value={form.siteId} onChange={(e) => setForm({ ...form, siteId: Number(e.target.value) })}>{sites.map((site) => <option key={site.id} value={site.id}>{site.code} — {site.name}</option>)}</select></label>
                <label className="text-xs font-bold text-gray-500">Status *<select required className={inputClass()} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>{definition.statuses.map((status) => <option key={status}>{status}</option>)}</select></label>
                <label className="text-xs font-bold text-gray-500">Priority<select className={inputClass()} value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}><option>Critical</option><option>High</option><option>Medium</option><option>Low</option></select></label>
                <label className="text-xs font-bold text-gray-500">Owner<input className={inputClass()} value={form.owner} onChange={(e) => setForm({ ...form, owner: e.target.value })} /></label>
                <label className="text-xs font-bold text-gray-500">Department<input className={inputClass()} value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} /></label>
                <label className="text-xs font-bold text-gray-500">Reference<input className={inputClass()} value={form.reference} onChange={(e) => setForm({ ...form, reference: e.target.value })} /></label>
                <label className="text-xs font-bold text-gray-500">Product / Asset<input className={inputClass()} value={form.product} onChange={(e) => setForm({ ...form, product: e.target.value })} /></label>
                <label className="text-xs font-bold text-gray-500">Lot / Serial<input className={inputClass()} value={form.lotNumber} onChange={(e) => setForm({ ...form, lotNumber: e.target.value })} /></label>
                <label className="text-xs font-bold text-gray-500">Occurred date<input type="date" className={inputClass()} value={form.occurredAt} onChange={(e) => setForm({ ...form, occurredAt: e.target.value })} /></label>
                <label className="text-xs font-bold text-gray-500">Due date<input type="date" className={inputClass()} value={form.dueAt} onChange={(e) => setForm({ ...form, dueAt: e.target.value })} /></label>
              </div>
              <div className="my-6 border-t border-gray-100 dark:border-gray-800" />
              <h3 className="mb-4 text-sm font-bold uppercase tracking-wide text-gray-500">Module-specific information</h3>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {fields.map((field) => (
                  <label key={field.key} className={`text-xs font-bold text-gray-500 ${field.type === "textarea" ? "sm:col-span-2" : ""}`}>
                    {field.label}
                    {field.type === "textarea" ? (
                      <textarea className={`${inputClass()} min-h-24 py-3`} value={String(details[field.key] ?? "")} onChange={(e) => setDetails({ ...details, [field.key]: e.target.value })} />
                    ) : field.type === "boolean" ? (
                      <span className="mt-3 flex h-11 items-center gap-3 rounded-lg border border-gray-200 px-3 dark:border-gray-700"><input type="checkbox" checked={Boolean(details[field.key])} onChange={(e) => setDetails({ ...details, [field.key]: e.target.checked })} /><span className="text-sm font-medium text-gray-700 dark:text-gray-200">Yes / required</span></span>
                    ) : (
                      <input type={field.type || "text"} step={field.type === "number" ? "any" : undefined} className={inputClass()} value={String(details[field.key] ?? "")} onChange={(e) => setDetails({ ...details, [field.key]: field.type === "number" ? (e.target.value === "" ? "" : Number(e.target.value)) : e.target.value })} />
                    )}
                  </label>
                ))}
              </div>
              {editing && (
                <>
                  <div className="my-6 border-t border-gray-100 dark:border-gray-800" />
                  <div className="grid gap-6 lg:grid-cols-2">
                    <section>
                      <div className="mb-3 flex items-center justify-between"><div><h3 className="text-sm font-bold uppercase tracking-wide text-gray-500">Evidence & Attachments</h3><p className="text-xs text-gray-400">Maximum 20 MB per file</p></div><label className="cursor-pointer rounded-lg bg-gray-100 px-3 py-2 text-xs font-bold text-gray-700 dark:bg-gray-800 dark:text-gray-200">{uploading ? "Uploading…" : "+ Upload"}<input type="file" className="hidden" disabled={uploading} onChange={(e) => void upload(e.target.files?.[0])} /></label></div>
                      <div className="space-y-2">{attachments.map((file) => <button type="button" key={file.id} onClick={() => void downloadFile(file)} className="flex w-full items-center justify-between rounded-lg border border-gray-100 p-3 text-left text-sm hover:border-brand-300 dark:border-gray-800"><span><b className="text-gray-800 dark:text-gray-100">{file.fileName}</b><small className="mt-1 block text-gray-400">{file.uploadedBy} · {(file.size / 1024).toFixed(1)} KB</small></span><span className="text-xs font-bold text-brand-500">Download</span></button>)}</div>
                      {!attachments.length && <div className="rounded-lg border border-dashed border-gray-200 p-5 text-center text-xs text-gray-400 dark:border-gray-700">No evidence attached.</div>}
                    </section>
                    <section>
                      <div className="mb-3 flex items-center justify-between"><div><h3 className="text-sm font-bold uppercase tracking-wide text-gray-500">Approval Trail</h3><p className="text-xs text-gray-400">Electronic process-owner decisions</p></div><div className="flex gap-2"><button type="button" onClick={() => void decide("Rejected")} className="rounded-lg bg-error-50 px-3 py-2 text-xs font-bold text-error-600 dark:bg-error-500/10">Reject</button><button type="button" onClick={() => void decide("Approved")} className="rounded-lg bg-success-50 px-3 py-2 text-xs font-bold text-success-600 dark:bg-success-500/10">Approve</button></div></div>
                      <div className="space-y-2">{approvals.map((approval) => <div key={approval.id} className="rounded-lg border border-gray-100 p-3 dark:border-gray-800"><div className="flex justify-between gap-2"><b className="text-sm text-gray-800 dark:text-gray-100">{approval.stage}</b><StatusBadge value={approval.decision} /></div><p className="mt-2 text-xs text-gray-500 dark:text-gray-400">{approval.comments || "No comments"}</p><p className="mt-1 text-xs text-gray-400">{approval.approver} · {new Date(approval.decidedAt).toLocaleString()}</p></div>)}</div>
                      {!approvals.length && <div className="rounded-lg border border-dashed border-gray-200 p-5 text-center text-xs text-gray-400 dark:border-gray-700">No approval decision recorded.</div>}
                    </section>
                  </div>
                </>
              )}
            </div>
            <div className="sticky bottom-0 flex items-center justify-between border-t border-gray-200 bg-white px-6 py-4 dark:border-gray-800 dark:bg-gray-900">
              <div>{editing && <button type="button" onClick={() => void remove()} className="rounded-lg px-4 py-2 text-sm font-bold text-error-600 hover:bg-error-50 dark:hover:bg-error-500/10">Delete</button>}</div>
              <div className="flex gap-2"><button type="button" onClick={() => setEditorOpen(false)} className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-semibold dark:border-gray-700">Cancel</button><button disabled={saving} className="rounded-lg bg-brand-500 px-5 py-2 text-sm font-bold text-white disabled:opacity-50">{saving ? "Saving…" : "Save record"}</button></div>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
