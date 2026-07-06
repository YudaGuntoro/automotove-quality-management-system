"use client";

import { apiGet } from "@/cmms/api";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { ApiDocument } from "./types";
import { ErrorCard, LoadingCard, PageHeader, StatusBadge } from "./ui";

const corePhases = [
  ["Plan & Define", "Voice of Customer → feasibility → timing → risk register"],
  ["Design & Develop", "DFMEA → DVP&R → design review → special characteristics"],
  ["Process Design", "Flow diagram → PFMEA → Control Plan → MSA/SPC strategy"],
  ["Validate", "Trial run → capability → Run@Rate → PPAP submission"],
  ["Launch & Improve", "Safe launch → LPA → lessons learned → continual improvement"],
];
const digitalFlow = ["ERP / Customer EDI", "MES & Quality", "SCADA / IoT Gateway", "PLC / Machine", "Sensor / Gauge"];

export default function ModuleCatalogPage({ mode }: { mode: "TOOL" | "DIG" }) {
  const [documents, setDocuments] = useState<ApiDocument[]>([]);
  const [error, setError] = useState("");
  useEffect(() => { apiGet<ApiDocument[]>(`/api/documents?level=${mode}`).then(setDocuments).catch((e) => setError(e instanceof Error ? e.message : "Failed to load module")); }, [mode]);
  const digital = mode === "DIG";
  return (
    <>
      <PageHeader eyebrow={digital ? "Industry 4.0" : "AIAG · VDA · Lean · TPS"} title={digital ? "Digital Manufacturing Integration" : "Automotive Core Tools & Excellence"} description={digital ? "ISA-95-aligned data flow for traceability, machine condition, quality, downtime, OEE, maintenance, and energy dashboards." : "One connected product-quality planning chain from customer requirement through APQP, PPAP, FMEA, MSA, SPC, Control Plan, LPA, and operational excellence."} />
      <section className="mb-6 rounded-2xl bg-gradient-to-br from-gray-950 to-brand-950 p-6 text-white shadow-theme-md">
        <p className="text-xs font-bold uppercase tracking-[.2em] text-brand-300">{digital ? "Reference architecture" : "Implementation gate model"}</p>
        <div className={`mt-5 grid gap-3 ${digital ? "lg:grid-cols-5" : "lg:grid-cols-5"}`}>
          {(digital ? digitalFlow.map((x) => [x, "Secured bidirectional integration"]) : corePhases).map(([title, detail], index) => (
            <div key={title} className="relative rounded-xl border border-white/10 bg-white/5 p-4">
              <span className="mb-3 inline-flex size-7 items-center justify-center rounded-full bg-brand-500 text-xs font-bold">{index + 1}</span>
              <h3 className="font-bold">{title}</h3><p className="mt-2 text-xs leading-5 text-gray-300">{detail}</p>
            </div>
          ))}
        </div>
      </section>
      {error ? <ErrorCard message={error} /> : !documents.length ? <LoadingCard /> : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {documents.map((doc) => <Link key={doc.id} href={`/documents/${doc.id}`} className="group rounded-2xl border border-gray-200 bg-white p-5 shadow-theme-sm transition hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-theme-md dark:border-gray-800 dark:bg-white/[0.03]">
            <div className="flex items-start justify-between gap-3"><span className="rounded-lg bg-brand-50 px-2.5 py-1 text-xs font-bold text-brand-600 dark:bg-brand-500/10">{doc.code}</span><StatusBadge value={doc.status} /></div>
            <h2 className="mt-4 text-lg font-bold text-gray-900 group-hover:text-brand-600 dark:text-white">{doc.title}</h2>
            <p className="mt-3 text-xs leading-5 text-gray-500"><b>IATF:</b> {doc.iatfClauses}<br /><b>Owner:</b> {doc.processOwner}</p>
          </Link>)}
        </div>
      )}
    </>
  );
}
