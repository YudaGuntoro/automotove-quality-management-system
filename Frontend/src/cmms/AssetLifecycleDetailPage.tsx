"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { apiGet } from "./api";
import { formatDate, formatDateTime, formatNumber, statusText } from "./format";
import { Icon } from "./icons";
import { Badge, Feedback, TablePanel } from "./ui";
import type { Asset, SparePartLifecycleRow, SparePartReplacementHistory } from "./types";

type DetailTab = "profile" | "lifecycle" | "history";

function formatLife(value: number | string | null | undefined, unit: string) {
  if (value === null || value === undefined || value === "") {
    return "-";
  }

  return `${formatNumber(value)} ${unit === "hour" ? "Jam" : "Hari"}`;
}

function healthClass(status: string) {
  if (status === "NORMAL") return "bg-success-500";
  if (status === "WARNING") return "bg-warning-500";
  if (status === "CRITICAL" || status === "OVERDUE") return "bg-error-500";
  return "bg-gray-400";
}

function HealthCell({ row }: { row: SparePartLifecycleRow }) {
  const width = Math.max(0, Math.min(100, Number(row.health_percentage ?? 0)));
  return (
    <div className="min-w-36">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-gray-700 dark:text-gray-300">{row.health_percentage == null ? "-" : `${formatNumber(row.health_percentage)}%`}</span>
        <Badge value={row.status} />
      </div>
      <div className="mt-2 h-2 rounded-full bg-gray-100 dark:bg-white/[0.08]">
        <div className={`h-2 rounded-full ${healthClass(row.status)}`} style={{ width: `${row.health_percentage == null ? 0 : width}%` }} />
      </div>
    </div>
  );
}

export default function AssetLifecycleDetailPage() {
  const params = useParams<{ id: string }>();
  const assetId = Number(params.id);
  const [activeTab, setActiveTab] = useState<DetailTab>("lifecycle");
  const [asset, setAsset] = useState<Asset | null>(null);
  const [rows, setRows] = useState<SparePartLifecycleRow[]>([]);
  const [history, setHistory] = useState<SparePartReplacementHistory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const latestHistory = useMemo(() => history.slice(0, 12), [history]);

  const loadData = useCallback(async () => {
    if (!Number.isFinite(assetId) || assetId <= 0) {
      setError("Invalid asset id.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const [assetData, lifecycleData, historyData] = await Promise.all([
        apiGet<Asset>(`/api/assets/${assetId}`),
        apiGet<SparePartLifecycleRow[]>(`/api/spare-part-lifecycle/assets/${assetId}`),
        apiGet<SparePartReplacementHistory[]>(`/api/spare-part-lifecycle/history?asset_id=${assetId}`),
      ]);
      setAsset(assetData);
      setRows(lifecycleData || []);
      setHistory(historyData || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load asset lifecycle.");
    } finally {
      setLoading(false);
    }
  }, [assetId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-600 dark:text-brand-400">Asset Detail</p>
          <h1 className="mt-2 text-2xl font-semibold text-gray-900 dark:text-white">{asset ? `${asset.asset_code} - ${asset.asset_name}` : "Asset Lifecycle"}</h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{asset ? `${asset.production_line} / ${asset.location}` : "Spare part lifecycle by asset"}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link className="secondary-button" href="/assets">Back</Link>
          <Link className="primary-button" href={`/spare-part-lifecycle?asset_id=${assetId}`}><Icon name="box" />Lifecycle</Link>
          <button className="secondary-button" disabled={loading} onClick={() => void loadData()} type="button"><Icon name="refresh" />Refresh</button>
        </div>
      </div>

      <Feedback error={error} />

      <div className="flex max-w-full gap-2 overflow-x-auto rounded-lg border border-gray-200 bg-white p-2 shadow-theme-sm dark:border-gray-800 dark:bg-gray-900">
        {[
          { key: "profile", label: "Profile" },
          { key: "lifecycle", label: "Spare Part Lifecycle" },
          { key: "history", label: "Replacement History" },
        ].map((tab) => (
          <button
            className={[
              "h-10 shrink-0 rounded-md px-3 text-sm font-semibold transition-colors",
              activeTab === tab.key
                ? "bg-brand-500 text-white"
                : "text-gray-600 hover:bg-gray-100 hover:text-gray-900 dark:text-gray-300 dark:hover:bg-white/[0.06] dark:hover:text-white",
            ].join(" ")}
            key={tab.key}
            onClick={() => setActiveTab(tab.key as DetailTab)}
            type="button"
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === "profile" ? <ProfileTab asset={asset} /> : null}
      {activeTab === "lifecycle" ? <LifecycleTab loading={loading} rows={rows} /> : null}
      {activeTab === "history" ? <HistoryTab history={latestHistory} loading={loading} /> : null}
    </div>
  );
}

function ProfileTab({ asset }: { asset: Asset | null }) {
  const fields = asset ? [
    ["Asset Code", asset.asset_code],
    ["Asset Name", asset.asset_name],
    ["Type", asset.asset_type],
    ["Plant", asset.plant],
    ["Area", asset.area],
    ["Line", asset.production_line],
    ["Location", asset.location],
    ["Manufacturer", asset.manufacturer || "-"],
    ["Model", asset.model || "-"],
    ["Serial", asset.serial_number || "-"],
    ["Installation", formatDate(asset.installation_date)],
    ["Status", statusText(asset.status)],
  ] : [];

  return (
    <section className="rounded-md border border-gray-200 bg-white shadow-theme-sm dark:border-gray-800 dark:bg-gray-900">
      <div className="grid gap-px overflow-hidden rounded-md md:grid-cols-2 xl:grid-cols-3">
        {fields.map(([label, value]) => (
          <div className="bg-gray-50 p-4 dark:bg-white/[0.03]" key={label}>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gray-500 dark:text-gray-400">{label}</p>
            <p className="mt-2 text-sm font-semibold text-gray-900 dark:text-white">{value}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function LifecycleTab({ loading, rows }: { loading: boolean; rows: SparePartLifecycleRow[] }) {
  const columns = ["Spare Part", "Last Replacement", "Age", "Remaining", "Health", "Replacement Count"];
  return (
    <TablePanel>
      <table className="min-w-full">
        <thead className="bg-[#6D8AF3] text-white dark:bg-[#6D8AF3]/90">
          <tr>{columns.map((column) => <th className="min-w-36 px-5 py-3 text-left text-theme-xs font-semibold" key={column}>{column}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-gray-100 dark:divide-white/[0.05]">
          {loading ? (
            Array.from({ length: 5 }).map((_, index) => (
              <tr key={index}>{columns.map((column) => <td className="px-5 py-4" key={column}><div className="h-4 w-full animate-pulse rounded-md bg-gray-100 dark:bg-white/[0.05]" /></td>)}</tr>
            ))
          ) : rows.length ? rows.map((row) => (
            <tr className="hover:bg-gray-50 dark:hover:bg-white/[0.02]" key={`${row.asset_id}-${row.sparepart_id}`}>
              <td className="px-5 py-4 text-theme-sm text-gray-700 dark:text-gray-300"><span className="font-semibold">{row.part_code}</span><div className="text-xs text-gray-500 dark:text-gray-400">{row.part_name}</div></td>
              <td className="px-5 py-4 text-theme-sm text-gray-700 dark:text-gray-300">{formatDate(row.last_replacement_date)}<div className="text-xs text-gray-500 dark:text-gray-400">{row.last_replaced_by || "-"}</div></td>
              <td className="px-5 py-4 text-theme-sm text-gray-700 dark:text-gray-300">{formatLife(row.current_age, row.lifetime_unit)}</td>
              <td className="px-5 py-4 text-theme-sm text-gray-700 dark:text-gray-300">{formatLife(row.remaining_life, row.lifetime_unit)}</td>
              <td className="px-5 py-4"><HealthCell row={row} /></td>
              <td className="px-5 py-4 text-theme-sm text-gray-700 dark:text-gray-300">{formatNumber(row.replacement_count)}</td>
            </tr>
          )) : <tr><td className="px-5 py-8 text-center text-sm text-gray-500 dark:text-gray-400" colSpan={columns.length}>No data found.</td></tr>}
        </tbody>
      </table>
    </TablePanel>
  );
}

function HistoryTab({ history, loading }: { history: SparePartReplacementHistory[]; loading: boolean }) {
  const columns = ["Date", "Spare Part", "Qty", "Technician", "Work Order", "Reason"];
  return (
    <TablePanel>
      <table className="min-w-full">
        <thead className="bg-[#6D8AF3] text-white dark:bg-[#6D8AF3]/90">
          <tr>{columns.map((column) => <th className="min-w-36 px-5 py-3 text-left text-theme-xs font-semibold" key={column}>{column}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-gray-100 dark:divide-white/[0.05]">
          {loading ? (
            Array.from({ length: 5 }).map((_, index) => (
              <tr key={index}>{columns.map((column) => <td className="px-5 py-4" key={column}><div className="h-4 w-full animate-pulse rounded-md bg-gray-100 dark:bg-white/[0.05]" /></td>)}</tr>
            ))
          ) : history.length ? history.map((item) => (
            <tr className="hover:bg-gray-50 dark:hover:bg-white/[0.02]" key={item.id}>
              <td className="px-5 py-4 text-theme-sm text-gray-700 dark:text-gray-300">{formatDateTime(item.replacement_date)}</td>
              <td className="px-5 py-4 text-theme-sm text-gray-700 dark:text-gray-300">{item.part_code}<div className="text-xs text-gray-500 dark:text-gray-400">{item.part_name}</div></td>
              <td className="px-5 py-4 text-theme-sm text-gray-700 dark:text-gray-300">{formatNumber(item.quantity)}</td>
              <td className="px-5 py-4 text-theme-sm text-gray-700 dark:text-gray-300">{item.technician || "-"}</td>
              <td className="px-5 py-4 text-theme-sm text-gray-700 dark:text-gray-300">{item.wo_number || "-"}</td>
              <td className="px-5 py-4 text-theme-sm text-gray-700 dark:text-gray-300">{item.reason || "-"}</td>
            </tr>
          )) : <tr><td className="px-5 py-8 text-center text-sm text-gray-500 dark:text-gray-400" colSpan={columns.length}>No data found.</td></tr>}
        </tbody>
      </table>
    </TablePanel>
  );
}
