"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Modal } from "@/components/ui/modal";
import { apiGet, apiPatch, apiPost, buildQuery } from "./api";
import { getStoredUser } from "./auth";
import { formatDate, formatDateTime, formatNumber, toDateInput } from "./format";
import { Icon } from "./icons";
import { options, type SelectOption } from "./options";
import { Badge, Card, CardHeader, DataTableFooter, EntriesSelect, Feedback, InlineSearch, InlineSelect, SelectInput, TablePanel, TextareaInput, TextInput } from "./ui";
import type { Sparepart, SparepartOrder, UserResponse } from "./types";

type OrderFilters = {
  sparepart_id: string;
  status: string;
  search: string;
};

type OrderForm = {
  sparepart_id: string;
  requested_qty: string;
  priority: string;
  reason: string;
  notes: string;
};

type OrderActionType = "approve" | "reject" | "order" | "receive" | "cancel";

type OrderActionForm = {
  approved_qty: string;
  supplier: string;
  po_number: string;
  eta: string;
  qty_received: string;
  notes: string;
};

const emptyForm: OrderForm = {
  sparepart_id: "",
  requested_qty: "1",
  priority: "MEDIUM",
  reason: "",
  notes: "",
};

const emptyActionForm: OrderActionForm = {
  approved_qty: "",
  supplier: "",
  po_number: "",
  eta: "",
  qty_received: "",
  notes: "",
};

function filtersFromSearchParams(searchParams: Pick<URLSearchParams, "get">): OrderFilters {
  return {
    sparepart_id: searchParams.get("sparepart_id") || "",
    status: searchParams.get("status") || "",
    search: searchParams.get("search") || "",
  };
}

function sparepartLabel(sparepart: Sparepart) {
  return `${sparepart.part_code} - ${sparepart.part_name}`;
}

function orderTargetQty(order: SparepartOrder) {
  return order.approved_qty || order.requested_qty;
}

function orderRemainingQty(order: SparepartOrder) {
  return Math.max(0, orderTargetQty(order) - order.received_qty);
}

function actionTitle(type: OrderActionType | null) {
  if (type === "approve") return "Approve Request";
  if (type === "reject") return "Reject Request";
  if (type === "order") return "Mark as Ordered";
  if (type === "receive") return "Receive Sparepart";
  return "Cancel Request";
}

function actionDescription(type: OrderActionType | null) {
  if (type === "approve") return "Setujui qty yang akan diproses untuk pengadaan.";
  if (type === "reject") return "Tolak pengajuan dan isi alasan jika diperlukan.";
  if (type === "order") return "Isi supplier, nomor PO, dan estimasi kedatangan.";
  if (type === "receive") return "Terima barang masuk. Stok sparepart akan bertambah otomatis.";
  return "Batalkan pengajuan/order yang belum diterima.";
}

function actionSubmitLabel(type: OrderActionType | null) {
  if (type === "approve") return "Approve";
  if (type === "reject") return "Reject";
  if (type === "order") return "Set Ordered";
  if (type === "receive") return "Receive";
  return "Cancel Order";
}

export default function SparepartOrdersPage() {
  const searchParams = useSearchParams();
  const queryKey = searchParams.toString();
  const [user, setUser] = useState<UserResponse | null>(null);
  const [orders, setOrders] = useState<SparepartOrder[]>([]);
  const [spareparts, setSpareparts] = useState<Sparepart[]>([]);
  const [filters, setFilters] = useState<OrderFilters>(() => filtersFromSearchParams(searchParams));
  const [form, setForm] = useState<OrderForm>(() => ({ ...emptyForm, sparepart_id: searchParams.get("sparepart_id") || "" }));
  const [formOpen, setFormOpen] = useState(Boolean(searchParams.get("sparepart_id")));
  const [actionType, setActionType] = useState<OrderActionType | null>(null);
  const [actionOrder, setActionOrder] = useState<SparepartOrder | null>(null);
  const [actionForm, setActionForm] = useState<OrderActionForm>(emptyActionForm);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const sparepartOptions = useMemo<SelectOption[]>(() => spareparts.map((sparepart) => ({
    label: sparepartLabel(sparepart),
    value: String(sparepart.id),
  })), [spareparts]);

  const listPath = useMemo(() => `/api/sparepart-orders${buildQuery(filters)}`, [filters]);

  useEffect(() => {
    const nextFilters = filtersFromSearchParams(new URLSearchParams(queryKey));
    setFilters(nextFilters);
    if (nextFilters.sparepart_id) {
      setForm((current) => ({ ...current, sparepart_id: nextFilters.sparepart_id }));
      setFormOpen(true);
    }
  }, [queryKey]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [orderData, sparepartData] = await Promise.all([
        apiGet<SparepartOrder[]>(listPath),
        apiGet<Sparepart[]>("/api/spareparts"),
      ]);
      setUser(getStoredUser());
      setOrders(orderData || []);
      setSpareparts(sparepartData || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load sparepart orders.");
    } finally {
      setLoading(false);
    }
  }, [listPath]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    setPage(1);
  }, [filters, orders.length, pageSize]);

  const visibleOrders = useMemo(() => {
    const start = (page - 1) * pageSize;
    return orders.slice(start, start + pageSize);
  }, [orders, page, pageSize]);

  const selectedSparepart = useMemo(() => spareparts.find((item) => String(item.id) === form.sparepart_id), [form.sparepart_id, spareparts]);

  function openCreate() {
    setForm({ ...emptyForm, sparepart_id: filters.sparepart_id });
    setFormOpen(true);
    setError(null);
    setSuccess(null);
  }

  function closeActionModal(force = false) {
    if (saving && !force) {
      return;
    }

    setActionType(null);
    setActionOrder(null);
    setActionForm(emptyActionForm);
  }

  function openActionModal(type: OrderActionType, order: SparepartOrder) {
    setActionType(type);
    setActionOrder(order);
    setActionForm({
      approved_qty: String(order.approved_qty || order.requested_qty || ""),
      supplier: order.supplier || "",
      po_number: order.po_number || "",
      eta: toDateInput(order.eta),
      qty_received: type === "receive" ? String(orderRemainingQty(order) || "") : "",
      notes: "",
    });
    setError(null);
    setSuccess(null);
  }

  async function saveOrder(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form.sparepart_id) {
      setError("Sparepart wajib dipilih.");
      return;
    }

    if (!form.requested_qty || Number(form.requested_qty) <= 0) {
      setError("Requested Qty harus lebih besar dari 0.");
      return;
    }

    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      await apiPost<SparepartOrder>("/api/sparepart-orders", {
        sparepart_id: Number(form.sparepart_id),
        requested_qty: Number(form.requested_qty),
        priority: form.priority,
        reason: form.reason || null,
        notes: form.notes || null,
        requested_by: user?.full_name || user?.username || null,
      });
      setFormOpen(false);
      setSuccess("Sparepart request created.");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create sparepart request.");
    } finally {
      setSaving(false);
    }
  }

  async function submitAction(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!actionType || !actionOrder) {
      return;
    }

    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      const actor = user?.full_name || user?.username || null;
      if (actionType === "approve") {
        await apiPatch<SparepartOrder>(`/api/sparepart-orders/${actionOrder.id}/approve`, {
          approved_qty: actionForm.approved_qty ? Number(actionForm.approved_qty) : null,
          approved_by: actor,
          notes: actionForm.notes || null,
        });
      }

      if (actionType === "reject") {
        await apiPatch<SparepartOrder>(`/api/sparepart-orders/${actionOrder.id}/reject`, {
          rejected_by: actor,
          notes: actionForm.notes || null,
        });
      }

      if (actionType === "order") {
        await apiPatch<SparepartOrder>(`/api/sparepart-orders/${actionOrder.id}/order`, {
          ordered_by: actor,
          supplier: actionForm.supplier || null,
          po_number: actionForm.po_number || null,
          eta: actionForm.eta || null,
          notes: actionForm.notes || null,
        });
      }

      if (actionType === "receive") {
        await apiPatch<SparepartOrder>(`/api/sparepart-orders/${actionOrder.id}/receive`, {
          qty_received: Number(actionForm.qty_received),
          received_by: actor,
          notes: actionForm.notes || null,
        });
      }

      if (actionType === "cancel") {
        await apiPatch<SparepartOrder>(`/api/sparepart-orders/${actionOrder.id}/cancel`, {
          cancelled_by: actor,
          notes: actionForm.notes || null,
        });
      }

      closeActionModal(true);
      setSuccess("Sparepart order updated.");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update sparepart order.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-600 dark:text-brand-400">Inventory</p>
          <h1 className="mt-2 text-2xl font-semibold text-gray-900 dark:text-white">Sparepart Orders</h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Request, approve, order, and receive sparepart replenishment.</p>
        </div>
        <button className="secondary-button" disabled={loading} onClick={() => void loadData()} type="button"><Icon name="refresh" />Refresh</button>
      </div>

      <Feedback error={error} success={success} />

      {formOpen ? (
        <Card>
          <CardHeader action={<button className="icon-button" onClick={() => setFormOpen(false)} type="button"><Icon name="x" /></button>} description="Create request for low or out of stock sparepart" title="Request Sparepart Order" />
          <form className="grid grid-cols-1 gap-4 p-5 md:grid-cols-2 xl:grid-cols-3" onSubmit={(event) => void saveOrder(event)}>
            <SelectInput label="Sparepart" name="sparepart_id" onChange={(event) => setForm((current) => ({ ...current, sparepart_id: event.target.value }))} options={sparepartOptions} required value={form.sparepart_id} />
            <TextInput helper={selectedSparepart ? `Stock: ${formatNumber(selectedSparepart.stock_qty)} ${selectedSparepart.unit}, Min: ${formatNumber(selectedSparepart.minimum_stock)}` : undefined} label="Requested Qty" name="requested_qty" onChange={(event) => setForm((current) => ({ ...current, requested_qty: event.target.value }))} required type="number" value={form.requested_qty} />
            <SelectInput label="Priority" name="priority" onChange={(event) => setForm((current) => ({ ...current, priority: event.target.value }))} options={options.workOrderPriority} required value={form.priority} />
            <div className="md:col-span-2 xl:col-span-3"><TextareaInput label="Reason" name="reason" onChange={(event) => setForm((current) => ({ ...current, reason: event.target.value }))} value={form.reason} /></div>
            <div className="md:col-span-2 xl:col-span-3"><TextareaInput label="Notes" name="notes" onChange={(event) => setForm((current) => ({ ...current, notes: event.target.value }))} value={form.notes} /></div>
            <div className="flex flex-wrap items-center gap-2 md:col-span-2 xl:col-span-3"><button className="primary-button" disabled={saving} type="submit"><Icon name="check" />Submit Request</button><button className="secondary-button" onClick={() => setFormOpen(false)} type="button">Cancel</button></div>
          </form>
        </Card>
      ) : null}

      <TablePanel
        footer={<DataTableFooter onPageChange={setPage} page={page} pageSize={pageSize} total={orders.length} />}
        toolbarLeft={(
          <>
            <EntriesSelect onChange={(value) => { setPageSize(value); setPage(1); }} value={pageSize} />
            <InlineSelect onChange={(value) => setFilters((current) => ({ ...current, sparepart_id: value }))} options={sparepartOptions} placeholder="All Spareparts" value={filters.sparepart_id} />
            <InlineSelect onChange={(value) => setFilters((current) => ({ ...current, status: value }))} options={options.sparepartOrderStatus} placeholder="All Status" value={filters.status} />
            <button className="primary-button" onClick={openCreate} type="button"><Icon name="plus" />Request Order</button>
          </>
        )}
        toolbarRight={<InlineSearch onChange={(value) => setFilters((current) => ({ ...current, search: value }))} placeholder="Search orders" value={filters.search} />}
      >
        <table className="min-w-full">
          <thead className="bg-[#6D8AF3] text-white dark:bg-[#6D8AF3]/90">
            <tr>
              <th className="min-w-40 px-5 py-3 text-left text-theme-xs font-semibold">Order No</th>
              <th className="min-w-60 px-5 py-3 text-left text-theme-xs font-semibold">Sparepart</th>
              <th className="min-w-28 px-5 py-3 text-left text-theme-xs font-semibold">Qty</th>
              <th className="min-w-32 px-5 py-3 text-left text-theme-xs font-semibold">Received</th>
              <th className="min-w-36 px-5 py-3 text-left text-theme-xs font-semibold">Status</th>
              <th className="min-w-32 px-5 py-3 text-left text-theme-xs font-semibold">Priority</th>
              <th className="min-w-44 px-5 py-3 text-left text-theme-xs font-semibold">Requested</th>
              <th className="min-w-44 px-5 py-3 text-left text-theme-xs font-semibold">Supplier</th>
              <th className="min-w-36 px-5 py-3 text-left text-theme-xs font-semibold">ETA</th>
              <th className="min-w-72 px-5 py-3 text-center text-theme-xs font-semibold">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-white/[0.05]">
            {loading ? (
              Array.from({ length: 5 }).map((_, rowIndex) => <tr key={rowIndex}>{Array.from({ length: 10 }).map((__, cellIndex) => <td className="px-5 py-4" key={cellIndex}><div className="h-4 w-full animate-pulse rounded-md bg-gray-100 dark:bg-white/[0.05]" /></td>)}</tr>)
            ) : visibleOrders.length ? (
              visibleOrders.map((order) => (
                <tr key={order.id} className="hover:bg-gray-50 dark:hover:bg-white/[0.02]">
                  <td className="px-5 py-4 text-theme-sm font-semibold text-gray-900 dark:text-white">{order.order_number}</td>
                  <td className="px-5 py-4 text-theme-sm text-gray-700 dark:text-gray-300">
                    <span className="block font-medium text-gray-900 dark:text-white">{order.part_code || `Sparepart #${order.sparepart_id}`}</span>
                    <span className="mt-1 block text-gray-500 dark:text-gray-400">{order.part_name || "-"}</span>
                  </td>
                  <td className="px-5 py-4 text-theme-sm text-gray-700 dark:text-gray-300">{formatNumber(order.approved_qty || order.requested_qty)} {order.unit || ""}</td>
                  <td className="px-5 py-4 text-theme-sm text-gray-700 dark:text-gray-300">{formatNumber(order.received_qty)} {order.unit || ""}</td>
                  <td className="px-5 py-4"><Badge value={order.status} /></td>
                  <td className="px-5 py-4"><Badge value={order.priority} /></td>
                  <td className="px-5 py-4 text-theme-sm text-gray-500 dark:text-gray-400">
                    <span className="block">{order.requested_by || "-"}</span>
                    <span className="mt-1 block">{formatDateTime(order.requested_at)}</span>
                  </td>
                  <td className="px-5 py-4 text-theme-sm text-gray-700 dark:text-gray-300">
                    <span className="block">{order.supplier || "-"}</span>
                    <span className="mt-1 block text-gray-500 dark:text-gray-400">{order.po_number || ""}</span>
                  </td>
                  <td className="px-5 py-4 text-theme-sm text-gray-500 dark:text-gray-400">{formatDate(order.eta)}</td>
                  <td className="px-5 py-4">
                    <div className="flex flex-wrap justify-center gap-2">
                      {order.status === "REQUESTED" ? <button className="secondary-button h-9 px-3" disabled={saving} onClick={() => openActionModal("approve", order)} type="button">Approve</button> : null}
                      {order.status === "REQUESTED" ? <button className="secondary-button h-9 px-3" disabled={saving} onClick={() => openActionModal("reject", order)} type="button">Reject</button> : null}
                      {order.status === "APPROVED" ? <button className="secondary-button h-9 px-3" disabled={saving} onClick={() => openActionModal("order", order)} type="button">Order</button> : null}
                      {order.status === "ORDERED" || order.status === "PARTIAL_RECEIVED" ? <button className="secondary-button h-9 px-3" disabled={saving} onClick={() => openActionModal("receive", order)} type="button">Receive</button> : null}
                      {["REQUESTED", "APPROVED", "ORDERED"].includes(order.status) ? <button className="secondary-button h-9 px-3" disabled={saving} onClick={() => openActionModal("cancel", order)} type="button">Cancel</button> : null}
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr><td className="px-5 py-8 text-center text-sm text-gray-500 dark:text-gray-400" colSpan={10}>No sparepart orders found.</td></tr>
            )}
          </tbody>
        </table>
      </TablePanel>

      <Modal isOpen={Boolean(actionType && actionOrder)} onClose={closeActionModal} className="mx-4 max-w-[680px] overflow-hidden p-0" showCloseButton={false}>
        <div className="border-b border-gray-100 px-6 py-5 dark:border-white/[0.05]">
          <div className="flex items-start gap-4">
            <div className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-brand-500/10 text-brand-500 ring-1 ring-brand-500/20">
              <Icon className="size-6" name={actionType === "receive" ? "box" : "check"} />
            </div>
            <div className="min-w-0">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white/90">{actionTitle(actionType)}</h3>
              <p className="mt-1 text-sm leading-6 text-gray-500 dark:text-gray-400">{actionDescription(actionType)}</p>
              {actionOrder ? (
                <div className="mt-3 rounded-lg border border-gray-100 bg-gray-50 px-3 py-2 dark:border-white/[0.05] dark:bg-white/[0.03]">
                  <p className="text-sm font-semibold text-gray-900 dark:text-white">{actionOrder.order_number}</p>
                  <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{actionOrder.part_code} - {actionOrder.part_name}</p>
                </div>
              ) : null}
            </div>
          </div>
        </div>

        <form onSubmit={(event) => void submitAction(event)}>
          <div className="grid grid-cols-1 gap-4 px-6 py-5 md:grid-cols-2">
            {actionType === "approve" ? (
              <TextInput label="Approved Qty" name="approved_qty" onChange={(event) => setActionForm((current) => ({ ...current, approved_qty: event.target.value }))} required type="number" value={actionForm.approved_qty} />
            ) : null}

            {actionType === "order" ? (
              <>
                <TextInput label="Supplier" name="supplier" onChange={(event) => setActionForm((current) => ({ ...current, supplier: event.target.value }))} value={actionForm.supplier} />
                <TextInput label="PO Number" name="po_number" onChange={(event) => setActionForm((current) => ({ ...current, po_number: event.target.value }))} value={actionForm.po_number} />
                <TextInput label="ETA" name="eta" onChange={(event) => setActionForm((current) => ({ ...current, eta: event.target.value }))} type="date" value={actionForm.eta} />
              </>
            ) : null}

            {actionType === "receive" ? (
              <TextInput helper={actionOrder ? `Remaining: ${formatNumber(orderRemainingQty(actionOrder))} ${actionOrder.unit || ""}` : undefined} label="Qty Received" name="qty_received" onChange={(event) => setActionForm((current) => ({ ...current, qty_received: event.target.value }))} required type="number" value={actionForm.qty_received} />
            ) : null}

            <div className="md:col-span-2">
              <TextareaInput label="Notes" name="notes" onChange={(event) => setActionForm((current) => ({ ...current, notes: event.target.value }))} value={actionForm.notes} />
            </div>
          </div>
          <div className="flex items-center justify-end gap-3 border-t border-gray-100 px-6 py-4 dark:border-white/[0.05]">
            <button className="secondary-button" disabled={saving} onClick={() => closeActionModal()} type="button">Cancel</button>
            <button className="primary-button" disabled={saving} type="submit">{saving ? "Processing..." : actionSubmitLabel(actionType)}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
