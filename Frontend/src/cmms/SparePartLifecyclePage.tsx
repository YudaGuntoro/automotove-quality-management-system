"use client";

import { useCallback, useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Modal } from "@/components/ui/modal";
import { apiDelete, apiGet, apiPost, apiPut, buildQuery } from "./api";
import { formatCurrency, formatDate, formatDateTime, formatNumber, nowDateTimeLocal, statusText, toDateTimeLocalInput } from "./format";
import { Icon } from "./icons";
import { Badge, DataTableFooter, EntriesSelect, Feedback, InlineSearch, InlineSelect, SelectInput, TablePanel, TextareaInput, TextInput } from "./ui";
import type {
  Asset,
  Sparepart,
  SparePartLifecycleDashboard,
  SparePartLifecycleRow,
  SparePartLifecycleStandard,
  SparePartReplacementHistory,
  sparePartLifecycleStatuses,
  sparePartLifetimeTypes,
} from "./types";

type TabKey = "dashboard" | "installed" | "history" | "standards";
type LifecycleStatus = (typeof sparePartLifecycleStatuses)[number];
type LifetimeType = (typeof sparePartLifetimeTypes)[number];

type MappingFormState = {
  id: string;
  asset_id: string;
  sparepart_id: string;
  installed_date: string;
  installed_by: string;
  runtime_at_installation: string;
  manufacturer: string;
  standard_lifetime_type: LifetimeType;
  expected_lifetime_day: string;
  expected_lifetime_hour: string;
  warning_threshold_percentage: string;
  notes: string;
};

type HistoryFormState = {
  asset_id: string;
  sparepart_id: string;
  replacement_date: string;
  quantity: string;
  technician: string;
  work_order_id: string;
  reason: string;
  runtime_at_replacement: string;
  notes: string;
};

type StandardFormState = {
  sparepart_id: string;
  manufacturer: string;
  standard_lifetime_type: LifetimeType;
  expected_lifetime_day: string;
  expected_lifetime_hour: string;
  warning_threshold_percentage: string;
};

const tabs: { key: TabKey; label: string }[] = [
  { key: "dashboard", label: "Dashboard" },
  { key: "installed", label: "Installed Parts" },
  { key: "history", label: "Replacement History" },
  { key: "standards", label: "Standards" },
];

const statusOptions = [
  { label: "Normal", value: "NORMAL" },
  { label: "Warning", value: "WARNING" },
  { label: "Critical", value: "CRITICAL" },
  { label: "Overdue", value: "OVERDUE" },
  { label: "Unknown", value: "UNKNOWN" },
];

const lifetimeOptions = [
  { label: "Day Based", value: "DAY_BASED" },
  { label: "Running Hour Based", value: "RUNNING_HOUR_BASED" },
];

const emptyMappingForm: MappingFormState = {
  id: "",
  asset_id: "",
  sparepart_id: "",
  installed_date: nowDateTimeLocal(),
  installed_by: "",
  runtime_at_installation: "",
  manufacturer: "",
  standard_lifetime_type: "DAY_BASED",
  expected_lifetime_day: "180",
  expected_lifetime_hour: "",
  warning_threshold_percentage: "70",
  notes: "",
};

const emptyHistoryForm: HistoryFormState = {
  asset_id: "",
  sparepart_id: "",
  replacement_date: nowDateTimeLocal(),
  quantity: "1",
  technician: "",
  work_order_id: "",
  reason: "",
  runtime_at_replacement: "",
  notes: "",
};

const emptyStandardForm: StandardFormState = {
  sparepart_id: "",
  manufacturer: "",
  standard_lifetime_type: "DAY_BASED",
  expected_lifetime_day: "180",
  expected_lifetime_hour: "",
  warning_threshold_percentage: "70",
};

function parseNullableNumber(value: string) {
  return value === "" ? null : Number(value);
}

function statusTone(status: LifecycleStatus) {
  if (status === "NORMAL") return "bg-success-500";
  if (status === "WARNING") return "bg-warning-500";
  if (status === "CRITICAL" || status === "OVERDUE") return "bg-error-500";
  return "bg-gray-400";
}

function HealthIndicator({ row }: { row: SparePartLifecycleRow }) {
  const value = Math.max(0, Math.min(100, Number(row.health_percentage ?? 0)));
  return (
    <div className="min-w-36">
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs font-semibold text-gray-700 dark:text-gray-300">{row.health_percentage == null ? "-" : `${formatNumber(row.health_percentage)}%`}</span>
        <LifecycleStatusBadge status={row.status} />
      </div>
      <div className="mt-2 h-2 rounded-full bg-gray-100 dark:bg-white/[0.08]">
        <div className={`h-2 rounded-full ${statusTone(row.status)}`} style={{ width: `${row.health_percentage == null ? 0 : value}%` }} />
      </div>
    </div>
  );
}

function LifecycleStatusBadge({ status }: { status: LifecycleStatus }) {
  const className = status === "NORMAL"
    ? "border-success-500/20 bg-success-50 text-success-700 dark:border-success-500/30 dark:bg-success-500/10 dark:text-success-500"
    : status === "WARNING"
      ? "border-warning-500/25 bg-warning-50 text-warning-700 dark:border-warning-500/30 dark:bg-warning-500/10 dark:text-warning-500"
      : status === "CRITICAL" || status === "OVERDUE"
        ? "border-error-500/20 bg-error-50 text-error-700 dark:border-error-500/30 dark:bg-error-500/10 dark:text-error-500"
        : "border-gray-200 bg-gray-50 text-gray-600 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300";

  return <span className={`inline-flex w-fit items-center rounded-full border px-2.5 py-1 text-xs font-semibold ${className}`}>{statusText(status)}</span>;
}

function StatTile({ label, value, sub }: { label: string; value: string | number; sub?: string }) {
  return (
    <section className="rounded-md border border-gray-200 bg-white p-4 shadow-theme-sm dark:border-gray-800 dark:bg-gray-900">
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gray-500 dark:text-gray-400">{label}</p>
      <p className="mt-3 text-2xl font-semibold text-gray-900 dark:text-white">{value}</p>
      {sub ? <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{sub}</p> : null}
    </section>
  );
}

export default function SparePartLifecyclePage() {
  const searchParams = useSearchParams();
  const [activeTab, setActiveTab] = useState<TabKey>("dashboard");
  const [dashboard, setDashboard] = useState<SparePartLifecycleDashboard | null>(null);
  const [rows, setRows] = useState<SparePartLifecycleRow[]>([]);
  const [standards, setStandards] = useState<SparePartLifecycleStandard[]>([]);
  const [history, setHistory] = useState<SparePartReplacementHistory[]>([]);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [spareparts, setSpareparts] = useState<Sparepart[]>([]);
  const [assetFilter, setAssetFilter] = useState(() => searchParams.get("asset_id") || "");
  const [sparepartFilter, setSparepartFilter] = useState(() => searchParams.get("sparepart_id") || "");
  const [statusFilter, setStatusFilter] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [historyPage, setHistoryPage] = useState(1);
  const [historyPageSize, setHistoryPageSize] = useState(10);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [mappingOpen, setMappingOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [standardOpen, setStandardOpen] = useState(false);
  const [mappingForm, setMappingForm] = useState<MappingFormState>(emptyMappingForm);
  const [historyForm, setHistoryForm] = useState<HistoryFormState>(emptyHistoryForm);
  const [standardForm, setStandardForm] = useState<StandardFormState>(emptyStandardForm);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const assetOptions = useMemo(() => assets.map((asset) => ({ label: `${asset.asset_code} - ${asset.asset_name}`, value: String(asset.id) })), [assets]);
  const sparepartOptions = useMemo(() => spareparts.map((part) => ({ label: `${part.part_code} - ${part.part_name}`, value: String(part.id) })), [spareparts]);
  const visibleRows = useMemo(() => rows.slice((page - 1) * pageSize, page * pageSize), [page, pageSize, rows]);
  const visibleHistory = useMemo(() => history.slice((historyPage - 1) * historyPageSize, historyPage * historyPageSize), [history, historyPage, historyPageSize]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const query = buildQuery({
        asset_id: assetFilter,
        sparepart_id: sparepartFilter,
        status: statusFilter,
        search,
      });
      const historyQuery = buildQuery({
        asset_id: assetFilter,
        sparepart_id: sparepartFilter,
      });
      const [dashboardData, rowData, standardData, historyData, assetData, sparepartData] = await Promise.all([
        apiGet<SparePartLifecycleDashboard>("/api/spare-part-lifecycle/dashboard"),
        apiGet<SparePartLifecycleRow[]>(`/api/spare-part-lifecycle/mappings${query}`),
        apiGet<SparePartLifecycleStandard[]>(`/api/spare-part-lifecycle/standards${buildQuery({ search })}`),
        apiGet<SparePartReplacementHistory[]>(`/api/spare-part-lifecycle/history${historyQuery}`),
        apiGet<Asset[]>("/api/assets"),
        apiGet<Sparepart[]>("/api/spareparts"),
      ]);

      setDashboard(dashboardData);
      setRows(rowData || []);
      setStandards(standardData || []);
      setHistory(historyData || []);
      setAssets(assetData || []);
      setSpareparts(sparepartData || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load spare part lifecycle data.");
    } finally {
      setLoading(false);
    }
  }, [assetFilter, search, sparepartFilter, statusFilter]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    setPage(1);
    setHistoryPage(1);
  }, [assetFilter, sparepartFilter, statusFilter, search]);

  function openCreateMapping() {
    setMappingForm(emptyMappingForm);
    setMappingOpen(true);
    setError(null);
    setSuccess(null);
  }

  function openEditMapping(row: SparePartLifecycleRow) {
    setMappingForm({
      id: String(row.mapping_id || ""),
      asset_id: String(row.asset_id),
      sparepart_id: String(row.sparepart_id),
      installed_date: toDateTimeLocalInput(row.installed_date),
      installed_by: row.installed_by || "",
      runtime_at_installation: row.runtime_at_installation == null ? "" : String(row.runtime_at_installation),
      manufacturer: row.manufacturer || "",
      standard_lifetime_type: row.standard_lifetime_type,
      expected_lifetime_day: row.expected_lifetime_day == null ? "" : String(row.expected_lifetime_day),
      expected_lifetime_hour: row.expected_lifetime_hour == null ? "" : String(row.expected_lifetime_hour),
      warning_threshold_percentage: "70",
      notes: row.notes || "",
    });
    setMappingOpen(true);
    setError(null);
    setSuccess(null);
  }

  function openCreateHistory(row?: SparePartLifecycleRow) {
    setHistoryForm({
      ...emptyHistoryForm,
      asset_id: row ? String(row.asset_id) : "",
      sparepart_id: row ? String(row.sparepart_id) : "",
      technician: row?.last_replaced_by || "",
    });
    setHistoryOpen(true);
    setError(null);
    setSuccess(null);
  }

  function openStandardForm(standard?: SparePartLifecycleStandard) {
    setStandardForm(standard ? {
      sparepart_id: String(standard.sparepart_id),
      manufacturer: standard.manufacturer || "",
      standard_lifetime_type: standard.standard_lifetime_type,
      expected_lifetime_day: standard.expected_lifetime_day == null ? "" : String(standard.expected_lifetime_day),
      expected_lifetime_hour: standard.expected_lifetime_hour == null ? "" : String(standard.expected_lifetime_hour),
      warning_threshold_percentage: standard.warning_threshold_percentage == null ? "70" : String(standard.warning_threshold_percentage),
    } : emptyStandardForm);
    setStandardOpen(true);
    setError(null);
    setSuccess(null);
  }

  function updateMappingField(event: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) {
    const { name, value } = event.target;
    setMappingForm((current) => ({ ...current, [name]: value }));
  }

  function updateHistoryField(event: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) {
    const { name, value } = event.target;
    setHistoryForm((current) => ({ ...current, [name]: value }));
  }

  function updateStandardField(event: ChangeEvent<HTMLInputElement | HTMLSelectElement>) {
    const { name, value } = event.target;
    setStandardForm((current) => ({ ...current, [name]: value }));
  }

  async function saveMapping(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      const payload = {
        asset_id: Number(mappingForm.asset_id),
        sparepart_id: Number(mappingForm.sparepart_id),
        installed_date: mappingForm.installed_date || null,
        installed_by: mappingForm.installed_by || null,
        runtime_at_installation: parseNullableNumber(mappingForm.runtime_at_installation),
        manufacturer: mappingForm.manufacturer || null,
        standard_lifetime_type: mappingForm.standard_lifetime_type,
        expected_lifetime_day: mappingForm.standard_lifetime_type === "DAY_BASED" ? parseNullableNumber(mappingForm.expected_lifetime_day) : null,
        expected_lifetime_hour: mappingForm.standard_lifetime_type === "RUNNING_HOUR_BASED" ? parseNullableNumber(mappingForm.expected_lifetime_hour) : null,
        warning_threshold_percentage: parseNullableNumber(mappingForm.warning_threshold_percentage),
        notes: mappingForm.notes || null,
        is_active: true,
      };

      if (mappingForm.id) {
        await apiPut(`/api/spare-part-lifecycle/mappings/${mappingForm.id}`, payload);
        setSuccess("Lifecycle mapping updated.");
      } else {
        await apiPost("/api/spare-part-lifecycle/mappings", payload);
        setSuccess("Lifecycle mapping created.");
      }

      setMappingOpen(false);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save lifecycle mapping.");
    } finally {
      setSaving(false);
    }
  }

  async function saveHistory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      await apiPost("/api/spare-part-lifecycle/history", {
        asset_id: Number(historyForm.asset_id),
        sparepart_id: Number(historyForm.sparepart_id),
        replacement_date: historyForm.replacement_date || null,
        quantity: Number(historyForm.quantity),
        technician: historyForm.technician || null,
        work_order_id: parseNullableNumber(historyForm.work_order_id),
        reason: historyForm.reason || null,
        runtime_at_replacement: parseNullableNumber(historyForm.runtime_at_replacement),
        notes: historyForm.notes || null,
      });
      setHistoryOpen(false);
      setSuccess("Replacement history recorded.");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to record replacement history.");
    } finally {
      setSaving(false);
    }
  }

  async function saveStandard(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      await apiPost("/api/spare-part-lifecycle/standards", {
        sparepart_id: Number(standardForm.sparepart_id),
        manufacturer: standardForm.manufacturer || null,
        standard_lifetime_type: standardForm.standard_lifetime_type,
        expected_lifetime_day: standardForm.standard_lifetime_type === "DAY_BASED" ? parseNullableNumber(standardForm.expected_lifetime_day) : null,
        expected_lifetime_hour: standardForm.standard_lifetime_type === "RUNNING_HOUR_BASED" ? parseNullableNumber(standardForm.expected_lifetime_hour) : null,
        warning_threshold_percentage: parseNullableNumber(standardForm.warning_threshold_percentage),
      });
      setStandardOpen(false);
      setSuccess("Lifecycle standard saved.");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save lifecycle standard.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteMapping(row: SparePartLifecycleRow) {
    if (!row.mapping_id) {
      return;
    }

    setError(null);
    setSuccess(null);
    try {
      await apiDelete(`/api/spare-part-lifecycle/mappings/${row.mapping_id}`);
      setSuccess("Lifecycle mapping deleted.");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete mapping.");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-600 dark:text-brand-400">Lifecycle</p>
          <h1 className="mt-2 text-2xl font-semibold text-gray-900 dark:text-white">Spare Part Lifecycle</h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Installed parts, replacement age, health, and cost tracking.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button className="secondary-button" disabled={loading} onClick={() => void loadData()} type="button"><Icon name="refresh" />Refresh</button>
          <button className="primary-button" onClick={openCreateMapping} type="button"><Icon name="plus" />Mapping</button>
          <button className="secondary-button" onClick={() => openCreateHistory()} type="button"><Icon name="wrench" />Replacement</button>
        </div>
      </div>

      <Feedback error={error} success={success} />

      <div className="flex max-w-full gap-2 overflow-x-auto rounded-lg border border-gray-200 bg-white p-2 shadow-theme-sm dark:border-gray-800 dark:bg-gray-900">
        {tabs.map((tab) => (
          <button
            className={[
              "h-10 shrink-0 rounded-md px-3 text-sm font-semibold transition-colors",
              activeTab === tab.key
                ? "bg-brand-500 text-white"
                : "text-gray-600 hover:bg-gray-100 hover:text-gray-900 dark:text-gray-300 dark:hover:bg-white/[0.06] dark:hover:text-white",
            ].join(" ")}
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            type="button"
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === "dashboard" ? <DashboardTab dashboard={dashboard} loading={loading} /> : null}

      {activeTab === "installed" ? (
        <TablePanel
          footer={<DataTableFooter onPageChange={setPage} page={page} pageSize={pageSize} total={rows.length} />}
          toolbarLeft={(
            <>
              <EntriesSelect onChange={(value) => { setPageSize(value); setPage(1); }} value={pageSize} />
              <InlineSelect onChange={setAssetFilter} options={assetOptions} placeholder="All Assets" value={assetFilter} />
              <InlineSelect onChange={setSparepartFilter} options={sparepartOptions} placeholder="All Spareparts" value={sparepartFilter} />
              <InlineSelect onChange={setStatusFilter} options={statusOptions} placeholder="All Status" value={statusFilter} />
            </>
          )}
          toolbarRight={<InlineSearch onChange={setSearch} placeholder="Search lifecycle" value={search} />}
        >
          <LifecycleTable
            loading={loading}
            onDelete={(row) => void deleteMapping(row)}
            onEdit={openEditMapping}
            onHistory={openCreateHistory}
            rows={visibleRows}
            standardsMode={false}
          />
        </TablePanel>
      ) : null}

      {activeTab === "standards" ? (
        <TablePanel
          toolbarLeft={(
            <>
              <InlineSelect onChange={setSparepartFilter} options={sparepartOptions} placeholder="All Spareparts" value={sparepartFilter} />
              <button className="primary-button" onClick={() => openStandardForm()} type="button"><Icon name="plus" />Standard</button>
            </>
          )}
          toolbarRight={<InlineSearch onChange={setSearch} placeholder="Search standards" value={search} />}
        >
          <StandardTable
            loading={loading}
            onEdit={openStandardForm}
            spareparts={spareparts}
            standards={standards.filter((standard) => !sparepartFilter || String(standard.sparepart_id) === sparepartFilter)}
          />
        </TablePanel>
      ) : null}

      {activeTab === "history" ? (
        <TablePanel
          footer={<DataTableFooter onPageChange={setHistoryPage} page={historyPage} pageSize={historyPageSize} total={history.length} />}
          toolbarLeft={(
            <>
              <EntriesSelect onChange={(value) => { setHistoryPageSize(value); setHistoryPage(1); }} value={historyPageSize} />
              <InlineSelect onChange={setAssetFilter} options={assetOptions} placeholder="All Assets" value={assetFilter} />
              <InlineSelect onChange={setSparepartFilter} options={sparepartOptions} placeholder="All Spareparts" value={sparepartFilter} />
              <button className="primary-button" onClick={() => openCreateHistory()} type="button"><Icon name="plus" />Record</button>
            </>
          )}
        >
          <HistoryTable history={visibleHistory} loading={loading} />
        </TablePanel>
      ) : null}

      <MappingModal
        assetOptions={assetOptions}
        form={mappingForm}
        isOpen={mappingOpen}
        onChange={updateMappingField}
        onClose={() => setMappingOpen(false)}
        onSubmit={(event) => void saveMapping(event)}
        saving={saving}
        sparepartOptions={sparepartOptions}
      />

      <HistoryModal
        assetOptions={assetOptions}
        form={historyForm}
        isOpen={historyOpen}
        onChange={updateHistoryField}
        onClose={() => setHistoryOpen(false)}
        onSubmit={(event) => void saveHistory(event)}
        saving={saving}
        sparepartOptions={sparepartOptions}
      />

      <StandardModal
        form={standardForm}
        isOpen={standardOpen}
        onChange={updateStandardField}
        onClose={() => setStandardOpen(false)}
        onSubmit={(event) => void saveStandard(event)}
        saving={saving}
        sparepartOptions={sparepartOptions}
      />
    </div>
  );
}

function DashboardTab({ dashboard, loading }: { dashboard: SparePartLifecycleDashboard | null; loading: boolean }) {
  return (
    <div className="space-y-5">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        <StatTile label="Installed" value={loading ? "-" : dashboard?.total_installed_spare_parts ?? 0} />
        <StatTile label="Near EOL" value={loading ? "-" : dashboard?.near_end_of_life_count ?? 0} />
        <StatTile label="Overdue" value={loading ? "-" : dashboard?.overdue_replacement_count ?? 0} />
        <StatTile label="Monthly Cost" value={loading ? "-" : formatCurrency(dashboard?.monthly_spare_part_cost ?? 0)} />
        <StatTile label="Yearly Cost" value={loading ? "-" : formatCurrency(dashboard?.yearly_spare_part_cost ?? 0)} sub={dashboard?.asset_with_highest_replacement_frequency?.asset_code} />
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <SimpleLifecyclePanel rows={dashboard?.near_end_of_life || []} title="Near End Of Life" />
        <SimpleLifecyclePanel rows={dashboard?.overdue_replacement || []} title="Overdue Replacement" />
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <section className="rounded-md border border-gray-200 bg-white shadow-theme-sm dark:border-gray-800 dark:bg-gray-900">
          <div className="border-b border-gray-100 px-5 py-4 dark:border-gray-800">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Frequently Replaced Parts</h2>
          </div>
          <div className="overflow-x-auto p-4">
            <table className="min-w-full">
              <thead className="bg-[#6D8AF3] text-white dark:bg-[#6D8AF3]/90">
                <tr>
                  <th className="min-w-44 px-5 py-3 text-left text-theme-xs font-semibold">Spare Part</th>
                  <th className="min-w-32 px-5 py-3 text-left text-theme-xs font-semibold">Total</th>
                  <th className="min-w-40 px-5 py-3 text-left text-theme-xs font-semibold">Last Replacement</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-white/[0.05]">
                {(dashboard?.frequently_replaced_parts || []).map((item) => (
                  <tr key={item.sparepart_id}>
                    <td className="px-5 py-4 text-theme-sm text-gray-700 dark:text-gray-300">{item.part_code} - {item.part_name}</td>
                    <td className="px-5 py-4 text-theme-sm text-gray-700 dark:text-gray-300">{formatNumber(item.total_replacement)}</td>
                    <td className="px-5 py-4 text-theme-sm text-gray-700 dark:text-gray-300">{formatDate(item.last_replacement_date)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="rounded-md border border-gray-200 bg-white shadow-theme-sm dark:border-gray-800 dark:bg-gray-900">
          <div className="border-b border-gray-100 px-5 py-4 dark:border-gray-800">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Spare Part Cost Analysis</h2>
          </div>
          <div className="grid gap-4 p-4 lg:grid-cols-2">
            <CostList title="Cost Per Asset" items={(dashboard?.cost_per_asset || []).map((item) => ({ key: item.asset_id, label: `${item.asset_code} - ${item.asset_name}`, cost: item.cost }))} />
            <CostList title="Cost Per Spare Part" items={(dashboard?.cost_per_spare_part || []).map((item) => ({ key: item.sparepart_id, label: `${item.part_code} - ${item.part_name}`, cost: item.cost }))} />
          </div>
        </section>
      </div>
    </div>
  );
}

function SimpleLifecyclePanel({ rows, title }: { rows: SparePartLifecycleRow[]; title: string }) {
  return (
    <section className="rounded-md border border-gray-200 bg-white shadow-theme-sm dark:border-gray-800 dark:bg-gray-900">
      <div className="border-b border-gray-100 px-5 py-4 dark:border-gray-800">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white">{title}</h2>
      </div>
      <div className="overflow-x-auto p-4">
        <table className="min-w-full">
          <thead className="bg-[#6D8AF3] text-white dark:bg-[#6D8AF3]/90">
            <tr>
              <th className="min-w-40 px-5 py-3 text-left text-theme-xs font-semibold">Asset</th>
              <th className="min-w-44 px-5 py-3 text-left text-theme-xs font-semibold">Spare Part</th>
              <th className="min-w-32 px-5 py-3 text-left text-theme-xs font-semibold">Used</th>
              <th className="min-w-32 px-5 py-3 text-left text-theme-xs font-semibold">Remaining</th>
              <th className="min-w-32 px-5 py-3 text-left text-theme-xs font-semibold">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-white/[0.05]">
            {rows.length ? rows.map((row) => (
              <tr key={`${row.asset_id}-${row.sparepart_id}`}>
                <td className="px-5 py-4 text-theme-sm text-gray-700 dark:text-gray-300">{row.asset_code}</td>
                <td className="px-5 py-4 text-theme-sm text-gray-700 dark:text-gray-300">{row.part_code} - {row.part_name}</td>
                <td className="px-5 py-4 text-theme-sm text-gray-700 dark:text-gray-300">{formatLife(row.current_age, row.lifetime_unit)}</td>
                <td className="px-5 py-4 text-theme-sm text-gray-700 dark:text-gray-300">{formatLife(row.remaining_life, row.lifetime_unit)}</td>
                <td className="px-5 py-4"><LifecycleStatusBadge status={row.status} /></td>
              </tr>
            )) : <tr><td className="px-5 py-8 text-center text-sm text-gray-500 dark:text-gray-400" colSpan={5}>No data found.</td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function CostList({ items, title }: { title: string; items: { key: number; label: string; cost: number }[] }) {
  return (
    <div>
      <h3 className="text-sm font-semibold text-gray-900 dark:text-white">{title}</h3>
      <div className="mt-3 divide-y divide-gray-100 rounded-md border border-gray-100 dark:divide-white/[0.05] dark:border-white/[0.05]">
        {items.length ? items.map((item) => (
          <div className="flex items-center justify-between gap-4 px-4 py-3 text-sm" key={item.key}>
            <span className="min-w-0 truncate text-gray-700 dark:text-gray-300">{item.label}</span>
            <span className="shrink-0 font-semibold text-gray-900 dark:text-white">{formatCurrency(item.cost)}</span>
          </div>
        )) : <div className="px-4 py-6 text-center text-sm text-gray-500 dark:text-gray-400">No data found.</div>}
      </div>
    </div>
  );
}

function LifecycleTable({
  loading,
  onDelete,
  onEdit,
  onHistory,
  rows,
  standardsMode,
}: {
  loading: boolean;
  onDelete: (row: SparePartLifecycleRow) => void;
  onEdit: (row: SparePartLifecycleRow) => void;
  onHistory: (row: SparePartLifecycleRow) => void;
  rows: SparePartLifecycleRow[];
  standardsMode: boolean;
}) {
  const columns = standardsMode
    ? ["Asset", "Spare Part", "Manufacturer", "Lifetime", "Expected", "Health", "Action"]
    : ["Asset", "Spare Part", "Installed", "Last Replacement", "Age", "Remaining", "Health", "Action"];

  return (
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
            <td className="px-5 py-4 text-theme-sm text-gray-700 dark:text-gray-300">
              <Link className="font-semibold text-brand-600 hover:text-brand-700 dark:text-brand-400" href={`/assets/${row.asset_id}`}>{row.asset_code}</Link>
              <div className="text-xs text-gray-500 dark:text-gray-400">{row.asset_name}</div>
            </td>
            <td className="px-5 py-4 text-theme-sm text-gray-700 dark:text-gray-300">
              <span className="font-semibold">{row.part_code}</span>
              <div className="text-xs text-gray-500 dark:text-gray-400">{row.part_name}</div>
            </td>
            {standardsMode ? (
              <>
                <td className="px-5 py-4 text-theme-sm text-gray-700 dark:text-gray-300">{row.manufacturer || "-"}</td>
                <td className="px-5 py-4"><Badge value={row.standard_lifetime_type} /></td>
                <td className="px-5 py-4 text-theme-sm text-gray-700 dark:text-gray-300">{row.standard_lifetime_type === "DAY_BASED" ? formatLife(row.expected_lifetime_day, "day") : formatLife(row.expected_lifetime_hour, "hour")}</td>
                <td className="px-5 py-4"><HealthIndicator row={row} /></td>
              </>
            ) : (
              <>
                <td className="px-5 py-4 text-theme-sm text-gray-700 dark:text-gray-300">{formatDate(row.installed_date)}<div className="text-xs text-gray-500 dark:text-gray-400">{row.installed_by || "-"}</div></td>
                <td className="px-5 py-4 text-theme-sm text-gray-700 dark:text-gray-300">{formatDate(row.last_replacement_date)}<div className="text-xs text-gray-500 dark:text-gray-400">{row.last_replaced_by || "-"}</div></td>
                <td className="px-5 py-4 text-theme-sm text-gray-700 dark:text-gray-300">{formatLife(row.current_age, row.lifetime_unit)}</td>
                <td className="px-5 py-4 text-theme-sm text-gray-700 dark:text-gray-300">{formatLife(row.remaining_life, row.lifetime_unit)}</td>
                <td className="px-5 py-4"><HealthIndicator row={row} /></td>
              </>
            )}
            <td className="px-5 py-4">
              <div className="flex items-center gap-3">
                <button aria-label="Edit" className="text-warning-500 transition-colors hover:text-warning-600" onClick={() => onEdit(row)} type="button"><Icon className="h-5 w-5" name="edit" /></button>
                <button aria-label="Replacement" className="text-brand-500 transition-colors hover:text-brand-600" onClick={() => onHistory(row)} type="button"><Icon className="h-5 w-5" name="wrench" /></button>
                <button aria-label="Delete" className="text-error-500 transition-colors hover:text-error-600" onClick={() => onDelete(row)} type="button"><Icon className="h-5 w-5" name="trash" /></button>
              </div>
            </td>
          </tr>
        )) : <tr><td className="px-5 py-8 text-center text-sm text-gray-500 dark:text-gray-400" colSpan={columns.length}>No data found.</td></tr>}
      </tbody>
    </table>
  );
}

function HistoryTable({ history, loading }: { history: SparePartReplacementHistory[]; loading: boolean }) {
  const columns = ["Date", "Asset", "Spare Part", "Qty", "Technician", "Work Order", "Reason", "Notes"];
  return (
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
            <td className="px-5 py-4 text-theme-sm text-gray-700 dark:text-gray-300">{item.asset_code}<div className="text-xs text-gray-500 dark:text-gray-400">{item.asset_name}</div></td>
            <td className="px-5 py-4 text-theme-sm text-gray-700 dark:text-gray-300">{item.part_code}<div className="text-xs text-gray-500 dark:text-gray-400">{item.part_name}</div></td>
            <td className="px-5 py-4 text-theme-sm text-gray-700 dark:text-gray-300">{formatNumber(item.quantity)}</td>
            <td className="px-5 py-4 text-theme-sm text-gray-700 dark:text-gray-300">{item.technician || "-"}</td>
            <td className="px-5 py-4 text-theme-sm text-gray-700 dark:text-gray-300">{item.wo_number || "-"}</td>
            <td className="px-5 py-4 text-theme-sm text-gray-700 dark:text-gray-300">{item.reason || "-"}</td>
            <td className="px-5 py-4 text-theme-sm text-gray-700 dark:text-gray-300">{item.notes || "-"}</td>
          </tr>
        )) : <tr><td className="px-5 py-8 text-center text-sm text-gray-500 dark:text-gray-400" colSpan={columns.length}>No data found.</td></tr>}
      </tbody>
    </table>
  );
}

function MappingModal({
  assetOptions,
  form,
  isOpen,
  onChange,
  onClose,
  onSubmit,
  saving,
  sparepartOptions,
}: {
  assetOptions: { label: string; value: string }[];
  form: MappingFormState;
  isOpen: boolean;
  onChange: (event: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => void;
  onClose: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  saving: boolean;
  sparepartOptions: { label: string; value: string }[];
}) {
  return (
    <Modal className="max-w-5xl p-6" isOpen={isOpen} onClose={onClose}>
      <form className="space-y-5" onSubmit={onSubmit}>
        <div className="pr-12">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white">{form.id ? "Edit Installed Spare Part" : "Add Installed Spare Part"}</h2>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Asset spare part mapping and lifecycle standard.</p>
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          <SelectInput label="Asset" name="asset_id" onChange={onChange} options={assetOptions} required value={form.asset_id} />
          <SelectInput label="Spare Part" name="sparepart_id" onChange={onChange} options={sparepartOptions} required value={form.sparepart_id} />
          <TextInput label="Installed Date" name="installed_date" onChange={onChange} required type="datetime-local" value={form.installed_date} />
          <TextInput label="Installed By" name="installed_by" onChange={onChange} value={form.installed_by} />
          <TextInput label="Runtime At Installation" name="runtime_at_installation" onChange={onChange} type="number" value={form.runtime_at_installation} />
          <TextInput label="Manufacturer" name="manufacturer" onChange={onChange} value={form.manufacturer} />
          <SelectInput label="Lifetime Type" name="standard_lifetime_type" onChange={onChange} options={lifetimeOptions} required value={form.standard_lifetime_type} />
          {form.standard_lifetime_type === "DAY_BASED" ? (
            <TextInput label="Expected Lifetime Day" name="expected_lifetime_day" onChange={onChange} required type="number" value={form.expected_lifetime_day} />
          ) : (
            <TextInput label="Expected Lifetime Hour" name="expected_lifetime_hour" onChange={onChange} required type="number" value={form.expected_lifetime_hour} />
          )}
          <TextInput label="Warning Threshold %" name="warning_threshold_percentage" onChange={onChange} type="number" value={form.warning_threshold_percentage} />
          <div className="md:col-span-2 xl:col-span-3">
            <TextareaInput label="Notes" name="notes" onChange={onChange} value={form.notes} />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button className="primary-button" disabled={saving} type="submit"><Icon name="check" />Save</button>
          <button className="secondary-button" onClick={onClose} type="button">Cancel</button>
        </div>
      </form>
    </Modal>
  );
}

function HistoryModal({
  assetOptions,
  form,
  isOpen,
  onChange,
  onClose,
  onSubmit,
  saving,
  sparepartOptions,
}: {
  assetOptions: { label: string; value: string }[];
  form: HistoryFormState;
  isOpen: boolean;
  onChange: (event: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => void;
  onClose: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  saving: boolean;
  sparepartOptions: { label: string; value: string }[];
}) {
  return (
    <Modal className="max-w-4xl p-6" isOpen={isOpen} onClose={onClose}>
      <form className="space-y-5" onSubmit={onSubmit}>
        <div className="pr-12">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Record Replacement</h2>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Replacement history is stored permanently.</p>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <SelectInput label="Asset" name="asset_id" onChange={onChange} options={assetOptions} required value={form.asset_id} />
          <SelectInput label="Spare Part" name="sparepart_id" onChange={onChange} options={sparepartOptions} required value={form.sparepart_id} />
          <TextInput label="Replacement Date" name="replacement_date" onChange={onChange} required type="datetime-local" value={form.replacement_date} />
          <TextInput label="Quantity" name="quantity" onChange={onChange} required type="number" value={form.quantity} />
          <TextInput label="Technician" name="technician" onChange={onChange} value={form.technician} />
          <TextInput label="Work Order Id" name="work_order_id" onChange={onChange} type="number" value={form.work_order_id} />
          <TextInput label="Reason" name="reason" onChange={onChange} value={form.reason} />
          <TextInput label="Runtime At Replacement" name="runtime_at_replacement" onChange={onChange} type="number" value={form.runtime_at_replacement} />
          <div className="md:col-span-2">
            <TextareaInput label="Notes" name="notes" onChange={onChange} value={form.notes} />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button className="primary-button" disabled={saving} type="submit"><Icon name="check" />Save</button>
          <button className="secondary-button" onClick={onClose} type="button">Cancel</button>
        </div>
      </form>
    </Modal>
  );
}

function StandardTable({
  loading,
  onEdit,
  spareparts,
  standards,
}: {
  loading: boolean;
  onEdit: (standard: SparePartLifecycleStandard) => void;
  spareparts: Sparepart[];
  standards: SparePartLifecycleStandard[];
}) {
  const partById = new Map(spareparts.map((part) => [part.id, part]));
  const columns = ["Spare Part", "Manufacturer", "Lifetime Type", "Expected", "Warning", "Updated", "Action"];

  return (
    <table className="min-w-full">
      <thead className="bg-[#6D8AF3] text-white dark:bg-[#6D8AF3]/90">
        <tr>{columns.map((column) => <th className="min-w-36 px-5 py-3 text-left text-theme-xs font-semibold" key={column}>{column}</th>)}</tr>
      </thead>
      <tbody className="divide-y divide-gray-100 dark:divide-white/[0.05]">
        {loading ? (
          Array.from({ length: 5 }).map((_, index) => (
            <tr key={index}>{columns.map((column) => <td className="px-5 py-4" key={column}><div className="h-4 w-full animate-pulse rounded-md bg-gray-100 dark:bg-white/[0.05]" /></td>)}</tr>
          ))
        ) : standards.length ? standards.map((standard) => {
          const part = partById.get(standard.sparepart_id);
          return (
            <tr className="hover:bg-gray-50 dark:hover:bg-white/[0.02]" key={standard.id}>
              <td className="px-5 py-4 text-theme-sm text-gray-700 dark:text-gray-300">
                <span className="font-semibold">{part?.part_code || `#${standard.sparepart_id}`}</span>
                <div className="text-xs text-gray-500 dark:text-gray-400">{part?.part_name || "-"}</div>
              </td>
              <td className="px-5 py-4 text-theme-sm text-gray-700 dark:text-gray-300">{standard.manufacturer || "-"}</td>
              <td className="px-5 py-4"><Badge value={standard.standard_lifetime_type} /></td>
              <td className="px-5 py-4 text-theme-sm text-gray-700 dark:text-gray-300">{standard.standard_lifetime_type === "DAY_BASED" ? formatLife(standard.expected_lifetime_day, "day") : formatLife(standard.expected_lifetime_hour, "hour")}</td>
              <td className="px-5 py-4 text-theme-sm text-gray-700 dark:text-gray-300">{formatNumber(standard.warning_threshold_percentage)}%</td>
              <td className="px-5 py-4 text-theme-sm text-gray-700 dark:text-gray-300">{formatDateTime(standard.updated_at)}</td>
              <td className="px-5 py-4">
                <button aria-label="Edit" className="text-warning-500 transition-colors hover:text-warning-600" onClick={() => onEdit(standard)} type="button"><Icon className="h-5 w-5" name="edit" /></button>
              </td>
            </tr>
          );
        }) : <tr><td className="px-5 py-8 text-center text-sm text-gray-500 dark:text-gray-400" colSpan={columns.length}>No data found.</td></tr>}
      </tbody>
    </table>
  );
}

function StandardModal({
  form,
  isOpen,
  onChange,
  onClose,
  onSubmit,
  saving,
  sparepartOptions,
}: {
  form: StandardFormState;
  isOpen: boolean;
  onChange: (event: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void;
  onClose: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  saving: boolean;
  sparepartOptions: { label: string; value: string }[];
}) {
  return (
    <Modal className="max-w-3xl p-6" isOpen={isOpen} onClose={onClose}>
      <form className="space-y-5" onSubmit={onSubmit}>
        <div className="pr-12">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Lifecycle Standard</h2>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Standard lifetime and warning threshold.</p>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <SelectInput label="Spare Part" name="sparepart_id" onChange={onChange} options={sparepartOptions} required value={form.sparepart_id} />
          <TextInput label="Manufacturer" name="manufacturer" onChange={onChange} value={form.manufacturer} />
          <SelectInput label="Lifetime Type" name="standard_lifetime_type" onChange={onChange} options={lifetimeOptions} required value={form.standard_lifetime_type} />
          {form.standard_lifetime_type === "DAY_BASED" ? (
            <TextInput label="Expected Lifetime Day" name="expected_lifetime_day" onChange={onChange} required type="number" value={form.expected_lifetime_day} />
          ) : (
            <TextInput label="Expected Lifetime Hour" name="expected_lifetime_hour" onChange={onChange} required type="number" value={form.expected_lifetime_hour} />
          )}
          <TextInput label="Warning Threshold %" name="warning_threshold_percentage" onChange={onChange} type="number" value={form.warning_threshold_percentage} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button className="primary-button" disabled={saving} type="submit"><Icon name="check" />Save</button>
          <button className="secondary-button" onClick={onClose} type="button">Cancel</button>
        </div>
      </form>
    </Modal>
  );
}

function formatLife(value: number | string | null | undefined, unit: string) {
  if (value === null || value === undefined || value === "") {
    return "-";
  }

  return `${formatNumber(value)} ${unit === "hour" ? "Jam" : "Hari"}`;
}
