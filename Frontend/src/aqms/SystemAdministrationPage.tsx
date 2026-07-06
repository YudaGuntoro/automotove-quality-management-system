"use client";

import { apiGet, apiPost, apiPut } from "@/cmms/api";
import { useEffect, useState } from "react";
import type { ActivityLog, AdminUser, Site } from "./types";
import { ErrorCard, LoadingCard, PageHeader, StatusBadge } from "./ui";

const roles = ["ADMIN", "QUALITY_MANAGER", "AUDITOR", "QUALITY_ENGINEER", "PRODUCTION_MANAGER", "SUPPLIER_QUALITY", "MAINTENANCE", "EHS", "OPERATOR", "VIEWER"];
const input = "mt-1 h-11 w-full rounded-lg border border-gray-200 bg-transparent px-3 text-sm text-gray-800 outline-none focus:border-brand-500 dark:border-gray-700 dark:text-gray-100";

export default function SystemAdministrationPage() {
  const [tab, setTab] = useState<"users" | "sites" | "activity">("users");
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [sites, setSites] = useState<Site[]>([]);
  const [activity, setActivity] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [userOpen, setUserOpen] = useState(false);
  const [siteOpen, setSiteOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<AdminUser | null>(null);
  const [editingSite, setEditingSite] = useState<Site | null>(null);
  const [userForm, setUserForm] = useState({ username: "", password: "", fullName: "", email: "", role: "VIEWER", department: "", siteCode: "PLANT-01", isActive: true });
  const [siteForm, setSiteForm] = useState({ code: "", name: "", address: "", timeZone: "Asia/Jakarta", isActive: true });

  async function load() {
    setLoading(true); setError("");
    try {
      const [userData, siteData, activityData] = await Promise.all([
        apiGet<AdminUser[]>("/api/admin/users"), apiGet<Site[]>("/api/sites"), apiGet<ActivityLog[]>("/api/activity?take=200")
      ]);
      setUsers(userData); setSites(siteData); setActivity(activityData);
    } catch (e) { setError(e instanceof Error ? e.message : "Failed to load administration data."); }
    finally { setLoading(false); }
  }
  useEffect(() => { void load(); }, []);

  function newUser() {
    setEditingUser(null); setUserForm({ username: "", password: "", fullName: "", email: "", role: "VIEWER", department: "", siteCode: sites[0]?.code || "PLANT-01", isActive: true }); setUserOpen(true);
  }
  function editUser(user: AdminUser) {
    setEditingUser(user); setUserForm({ username: user.username, password: "", fullName: user.fullName, email: user.email, role: user.role, department: user.department, siteCode: user.siteCode, isActive: user.isActive }); setUserOpen(true);
  }
  async function saveUser(e: React.FormEvent) {
    e.preventDefault();
    try {
      if (editingUser) await apiPut(`/api/admin/users/${editingUser.id}`, { fullName: userForm.fullName, email: userForm.email, role: userForm.role, department: userForm.department, siteCode: userForm.siteCode, isActive: userForm.isActive });
      else await apiPost("/api/admin/users", userForm);
      setUserOpen(false); await load();
    } catch (err) { setError(err instanceof Error ? err.message : "Failed to save user."); }
  }
  async function resetPassword() {
    if (!editingUser) return;
    const value = window.prompt(`New password for ${editingUser.username} (minimum 8 characters):`);
    if (!value) return;
    try { await apiPost(`/api/admin/users/${editingUser.id}/reset-password`, { newPassword: value }); setUserOpen(false); }
    catch (e) { setError(e instanceof Error ? e.message : "Password reset failed."); }
  }

  function newSite() { setEditingSite(null); setSiteForm({ code: "", name: "", address: "", timeZone: "Asia/Jakarta", isActive: true }); setSiteOpen(true); }
  function editSite(site: Site) { setEditingSite(site); setSiteForm({ code: site.code, name: site.name, address: site.address, timeZone: site.timeZone, isActive: site.isActive }); setSiteOpen(true); }
  async function saveSite(e: React.FormEvent) {
    e.preventDefault();
    try {
      if (editingSite) await apiPut(`/api/sites/${editingSite.id}`, siteForm); else await apiPost("/api/sites", siteForm);
      setSiteOpen(false); await load();
    } catch (err) { setError(err instanceof Error ? err.message : "Failed to save site."); }
  }

  return (
    <>
      <PageHeader eyebrow="Platform Control" title="System Administration" description="Manage users, access roles, manufacturing sites, and immutable operational activity history." action={tab === "users" ? <button onClick={newUser} className="rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-bold text-white">+ New user</button> : tab === "sites" ? <button onClick={newSite} className="rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-bold text-white">+ New site</button> : null} />
      {error && <div className="mb-4"><ErrorCard message={error} /></div>}
      <div className="mb-5 flex gap-2">{(["users", "sites", "activity"] as const).map((item) => <button key={item} onClick={() => setTab(item)} className={`rounded-lg px-4 py-2 text-sm font-bold capitalize ${tab === item ? "bg-brand-500 text-white" : "bg-white text-gray-600 shadow-theme-sm dark:bg-gray-800 dark:text-gray-300"}`}>{item === "activity" ? "Activity Log" : item}</button>)}</div>
      {loading ? <LoadingCard /> : (
        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-theme-sm dark:border-gray-800 dark:bg-white/[0.03]">
          {tab === "users" && <div className="overflow-x-auto"><table className="min-w-full text-left text-sm"><thead className="bg-gray-50 text-xs uppercase text-gray-500 dark:bg-gray-900"><tr><th className="px-5 py-4">User</th><th className="px-5 py-4">Role</th><th className="px-5 py-4">Department / Site</th><th className="px-5 py-4">Last login</th><th className="px-5 py-4">Status</th></tr></thead><tbody className="divide-y divide-gray-100 dark:divide-gray-800">{users.map((user) => <tr key={user.id} onClick={() => editUser(user)} className="cursor-pointer text-gray-700 hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-white/[0.03]"><td className="px-5 py-4"><p className="font-bold text-gray-900 dark:text-white">{user.fullName}</p><p className="text-xs text-gray-400">{user.username} · {user.email}</p></td><td className="px-5 py-4 font-semibold">{user.role.replaceAll("_", " ")}</td><td className="px-5 py-4">{user.department}<p className="text-xs text-gray-400">{user.siteCode}</p></td><td className="px-5 py-4">{user.lastLoginAt ? new Date(user.lastLoginAt).toLocaleString() : "Never"}</td><td className="px-5 py-4"><StatusBadge value={user.isActive ? "Active" : "Inactive"} /></td></tr>)}</tbody></table></div>}
          {tab === "sites" && <div className="grid gap-4 p-5 md:grid-cols-2">{sites.map((site) => <button key={site.id} onClick={() => editSite(site)} className="rounded-xl border border-gray-200 p-5 text-left hover:border-brand-300 dark:border-gray-700"><div className="flex justify-between"><span className="font-bold text-brand-500">{site.code}</span><StatusBadge value={site.isActive ? "Active" : "Inactive"} /></div><h3 className="mt-3 font-bold text-gray-900 dark:text-white">{site.name}</h3><p className="mt-2 text-sm text-gray-500 dark:text-gray-400">{site.address}</p><p className="mt-2 text-xs text-gray-400">{site.timeZone}</p></button>)}</div>}
          {tab === "activity" && <div className="divide-y divide-gray-100 dark:divide-gray-800">{activity.map((log) => <div key={log.id} className="flex flex-col gap-2 px-5 py-4 text-sm sm:flex-row sm:items-center sm:justify-between"><div><div className="flex items-center gap-2"><span className="rounded bg-gray-100 px-2 py-1 text-xs font-bold text-gray-600 dark:bg-gray-800 dark:text-gray-300">{log.action}</span><b className="text-gray-900 dark:text-white">{log.summary}</b></div><p className="mt-1 text-xs text-gray-400">{log.entityType} #{log.entityId}</p></div><div className="text-xs text-gray-400 sm:text-right"><b className="text-gray-600 dark:text-gray-300">{log.userName}</b><br />{new Date(log.occurredAt).toLocaleString()}</div></div>)}</div>}
        </div>
      )}

      {userOpen && <div className="fixed inset-0 z-[100000] flex items-center justify-center bg-gray-950/70 p-4"><form onSubmit={(e) => void saveUser(e)} className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-theme-xl dark:bg-gray-900"><div className="mb-5 flex justify-between"><h2 className="text-lg font-bold text-gray-900 dark:text-white">{editingUser ? `Edit ${editingUser.username}` : "New user"}</h2><button type="button" onClick={() => setUserOpen(false)}>Close</button></div><div className="grid gap-4 sm:grid-cols-2">
        <label className="text-xs font-bold text-gray-500">Username<input required disabled={Boolean(editingUser)} className={input} value={userForm.username} onChange={(e) => setUserForm({ ...userForm, username: e.target.value })} /></label>
        {!editingUser && <label className="text-xs font-bold text-gray-500">Initial password<input required minLength={8} type="password" className={input} value={userForm.password} onChange={(e) => setUserForm({ ...userForm, password: e.target.value })} /></label>}
        <label className="text-xs font-bold text-gray-500 sm:col-span-2">Full name<input required className={input} value={userForm.fullName} onChange={(e) => setUserForm({ ...userForm, fullName: e.target.value })} /></label>
        <label className="text-xs font-bold text-gray-500">Email<input type="email" className={input} value={userForm.email} onChange={(e) => setUserForm({ ...userForm, email: e.target.value })} /></label>
        <label className="text-xs font-bold text-gray-500">Role<select className={input} value={userForm.role} onChange={(e) => setUserForm({ ...userForm, role: e.target.value })}>{roles.map((x) => <option key={x}>{x}</option>)}</select></label>
        <label className="text-xs font-bold text-gray-500">Department<input className={input} value={userForm.department} onChange={(e) => setUserForm({ ...userForm, department: e.target.value })} /></label>
        <label className="text-xs font-bold text-gray-500">Site<select className={input} value={userForm.siteCode} onChange={(e) => setUserForm({ ...userForm, siteCode: e.target.value })}>{sites.map((x) => <option key={x.code}>{x.code}</option>)}</select></label>
        <label className="flex items-center gap-3 text-sm font-semibold text-gray-700 dark:text-gray-200"><input type="checkbox" checked={userForm.isActive} onChange={(e) => setUserForm({ ...userForm, isActive: e.target.checked })} /> Active account</label>
      </div><div className="mt-6 flex justify-between"><div>{editingUser && <button type="button" onClick={() => void resetPassword()} className="text-sm font-bold text-warning-600">Reset password</button>}</div><div className="flex gap-2"><button type="button" onClick={() => setUserOpen(false)} className="rounded-lg border px-4 py-2 text-sm">Cancel</button><button className="rounded-lg bg-brand-500 px-5 py-2 text-sm font-bold text-white">Save</button></div></div></form></div>}

      {siteOpen && <div className="fixed inset-0 z-[100000] flex items-center justify-center bg-gray-950/70 p-4"><form onSubmit={(e) => void saveSite(e)} className="w-full max-w-xl rounded-2xl bg-white p-6 shadow-theme-xl dark:bg-gray-900"><div className="mb-5 flex justify-between"><h2 className="text-lg font-bold dark:text-white">{editingSite ? `Edit ${editingSite.code}` : "New site"}</h2><button type="button" onClick={() => setSiteOpen(false)}>Close</button></div><div className="grid gap-4">
        <label className="text-xs font-bold text-gray-500">Site code<input required className={input} value={siteForm.code} onChange={(e) => setSiteForm({ ...siteForm, code: e.target.value })} /></label>
        <label className="text-xs font-bold text-gray-500">Site name<input required className={input} value={siteForm.name} onChange={(e) => setSiteForm({ ...siteForm, name: e.target.value })} /></label>
        <label className="text-xs font-bold text-gray-500">Address<textarea className={`${input} min-h-20 py-3`} value={siteForm.address} onChange={(e) => setSiteForm({ ...siteForm, address: e.target.value })} /></label>
        <label className="text-xs font-bold text-gray-500">Time zone<input className={input} value={siteForm.timeZone} onChange={(e) => setSiteForm({ ...siteForm, timeZone: e.target.value })} /></label>
        <label className="flex items-center gap-3 text-sm font-semibold"><input type="checkbox" checked={siteForm.isActive} onChange={(e) => setSiteForm({ ...siteForm, isActive: e.target.checked })} /> Active site</label>
      </div><div className="mt-6 flex justify-end gap-2"><button type="button" onClick={() => setSiteOpen(false)} className="rounded-lg border px-4 py-2 text-sm">Cancel</button><button className="rounded-lg bg-brand-500 px-5 py-2 text-sm font-bold text-white">Save</button></div></form></div>}
    </>
  );
}
