"use client";

import { apiGet } from "@/cmms/api";
import { useEffect, useState } from "react";
import type { Dashboard, OperationsSummary } from "./types";
import { ErrorCard, LoadingCard, PageHeader, StatusBadge } from "./ui";

const cards = [
  { key: "totalDocuments", label: "Controlled Documents", hint: "Level 1–4 + tools", color: "text-brand-600 bg-brand-50 dark:bg-brand-500/10" },
  { key: "openFindings", label: "Open Findings", hint: "NCR, CAR & CAPA", color: "text-error-600 bg-error-50 dark:bg-error-500/10" },
  { key: "overdueActions", label: "Overdue Actions", hint: "Immediate escalation", color: "text-warning-600 bg-warning-50 dark:bg-warning-500/10" },
  { key: "plannedAudits", label: "Planned Audits", hint: "System, process & LPA", color: "text-success-600 bg-success-50 dark:bg-success-500/10" },
] as const;

export default function AqmsDashboardPage() {
  const [data, setData] = useState<Dashboard | null>(null);
  const [operations, setOperations] = useState<OperationsSummary | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([apiGet<Dashboard>("/api/dashboard"), apiGet<OperationsSummary>("/api/operations/summary")])
      .then(([dashboard, operationData]) => { setData(dashboard); setOperations(operationData); })
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load dashboard"));
  }, []);

  if (error) return <ErrorCard message={error} />;
  if (!data) return <LoadingCard />;

  return (
    <>
      <PageHeader
        eyebrow="Nusakarya Automotive Quality"
        title="Integrated Management Cockpit"
        description="Live readiness view for IATF 16949, ISO 9001, ISO 14001, ISO 45001, customer-specific requirements, and manufacturing excellence."
        action={<div className="rounded-xl border border-success-200 bg-success-50 px-4 py-2 text-sm font-semibold text-success-700 dark:border-success-500/30 dark:bg-success-500/10 dark:text-success-400">System health: Operational</div>}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <div key={card.key} className="rounded-2xl border border-gray-200 bg-white p-5 shadow-theme-sm dark:border-gray-800 dark:bg-white/[0.03]">
            <div className={`mb-4 flex size-11 items-center justify-center rounded-xl text-lg font-bold ${card.color}`}>{card.label.charAt(0)}</div>
            <div className="text-3xl font-bold text-gray-900 dark:text-white">{data[card.key]}</div>
            <div className="mt-1 text-sm font-semibold text-gray-700 dark:text-gray-200">{card.label}</div>
            <div className="mt-1 text-xs text-gray-400">{card.hint}</div>
          </div>
        ))}
      </div>

      {operations && (
        <section className="mt-6 rounded-2xl border border-gray-200 bg-white p-5 shadow-theme-sm dark:border-gray-800 dark:bg-white/[0.03]">
          <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div><h2 className="font-bold text-gray-900 dark:text-white">Operational Suite Workload</h2><p className="text-xs text-gray-400">Live records across all operational AQMS modules</p></div>
            <div className="flex gap-4 text-sm"><span><b className="text-brand-500">{operations.total}</b> total</span><span><b className="text-error-500">{operations.overdue}</b> overdue</span><span><b className="text-warning-500">{operations.critical}</b> critical</span></div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
            {operations.byModule.slice(0, 7).map((item) => (
              <div key={item.module} className="rounded-xl border border-gray-100 p-3 dark:border-gray-800">
                <p className="truncate text-xs font-bold uppercase tracking-wide text-gray-400">{item.module.replaceAll("-", " ")}</p>
                <div className="mt-2 flex items-end justify-between"><span className="text-2xl font-bold text-gray-900 dark:text-white">{item.open}</span><span className="text-xs text-gray-400">of {item.total}</span></div>
              </div>
            ))}
          </div>
        </section>
      )}

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.35fr_1fr]">
        <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-theme-sm dark:border-gray-800 dark:bg-white/[0.03]">
          <div className="mb-5 flex items-center justify-between">
            <div><h2 className="font-bold text-gray-900 dark:text-white">Plant Performance</h2><p className="text-xs text-gray-400">July 2026 management review inputs</p></div>
            <StatusBadge value={`${data.approvedDocuments}/${data.totalDocuments} Approved`} />
          </div>
          <div className="space-y-5">
            {data.kpis.map((kpi) => {
              const good = kpi.lowerIsBetter ? kpi.actual <= kpi.target : kpi.actual >= kpi.target;
              const width = Math.min(100, Math.max(8, kpi.lowerIsBetter ? (kpi.target / Math.max(kpi.actual, .01)) * 88 : (kpi.actual / Math.max(kpi.target, .01)) * 88));
              return (
                <div key={kpi.kpiCode}>
                  <div className="mb-2 flex items-center justify-between gap-4 text-sm">
                    <span className="font-medium text-gray-700 dark:text-gray-200">{kpi.name}</span>
                    <span className={`font-bold ${good ? "text-success-600" : "text-error-600"}`}>{kpi.actual} {kpi.unit} <span className="font-normal text-gray-400">/ {kpi.target}</span></span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800"><div className={`h-full rounded-full ${good ? "bg-success-500" : "bg-error-500"}`} style={{ width: `${width}%` }} /></div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-theme-sm dark:border-gray-800 dark:bg-white/[0.03]">
          <h2 className="font-bold text-gray-900 dark:text-white">Action & Escalation Queue</h2>
          <p className="mb-4 text-xs text-gray-400">Risk-based priorities across departments</p>
          <div className="space-y-3">
            {data.recentActions.map((item) => (
              <div key={item.id} className="rounded-xl border border-gray-100 p-4 dark:border-gray-800">
                <div className="flex items-start justify-between gap-3">
                  <div><p className="text-xs font-bold text-brand-500">{item.recordNumber}</p><p className="mt-1 text-sm font-semibold text-gray-800 dark:text-white">{item.title}</p></div>
                  <StatusBadge value={item.status} />
                </div>
                <p className="mt-2 text-xs text-gray-400">{item.owner} · {item.department}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
