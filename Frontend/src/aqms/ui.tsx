import type { ReactNode } from "react";

export function PageHeader({ eyebrow, title, description, action }: { eyebrow: string; title: string; description: string; action?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p className="mb-1 text-xs font-bold uppercase tracking-[0.18em] text-brand-500">{eyebrow}</p>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{title}</h1>
        <p className="mt-2 max-w-3xl text-sm text-gray-500 dark:text-gray-400">{description}</p>
      </div>
      {action}
    </div>
  );
}

export function StatusBadge({ value }: { value: string }) {
  const tone = value === "Approved" || value === "Completed" || value === "Closed" || value === "Verified"
    ? "bg-success-50 text-success-700 dark:bg-success-500/15 dark:text-success-400"
    : value === "Draft" || value === "Planned"
      ? "bg-blue-light-50 text-blue-light-700 dark:bg-blue-light-500/15 dark:text-blue-light-400"
      : value === "Critical" || value === "Overdue"
        ? "bg-error-50 text-error-700 dark:bg-error-500/15 dark:text-error-400"
        : "bg-warning-50 text-warning-700 dark:bg-warning-500/15 dark:text-warning-400";
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${tone}`}>{value}</span>;
}

export function LoadingCard() {
  return <div className="rounded-2xl border border-gray-200 bg-white p-8 text-sm text-gray-500 shadow-theme-sm dark:border-gray-800 dark:bg-white/[0.03]">Loading AQMS data…</div>;
}

export function ErrorCard({ message }: { message: string }) {
  return <div className="rounded-2xl border border-error-200 bg-error-50 p-5 text-sm text-error-700 dark:border-error-500/30 dark:bg-error-500/10 dark:text-error-400">{message}</div>;
}
