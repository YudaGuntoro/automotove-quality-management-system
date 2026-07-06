import React from "react";
import { AlertIcon, BoltIcon, BoxCubeIcon, CheckCircleIcon, DocsIcon, GridIcon, GroupIcon, PlugInIcon, UserCircleIcon } from "../icons/index";

export type NavSubItem = { name: string; path: string; pro?: boolean; new?: boolean };
export type NavItem = { name: string; icon: React.ReactNode; path?: string; subItems?: NavSubItem[] };

export const navItems: NavItem[] = [
  { icon: <GridIcon />, name: "Management Cockpit", path: "/" },
  { icon: <BoxCubeIcon />, name: "Master Data", path: "/master-data" },
  {
    icon: <CheckCircleIcon />, name: "Inspection", subItems: [
      { name: "Incoming Inspection", path: "/operations/incoming-inspection" },
      { name: "In-Process Inspection", path: "/operations/in-process-inspection" },
      { name: "Final Inspection", path: "/operations/final-inspection" },
    ]
  },
  {
    icon: <AlertIcon />, name: "Quality Management", subItems: [
      { name: "Nonconformance (NCR)", path: "/operations/nonconformance" },
      { name: "CAPA & 8D", path: "/operations/capa-8d" },
      { name: "Customer Complaint", path: "/operations/customer-complaint" },
      { name: "Supplier Quality", path: "/operations/supplier-quality" },
    ]
  },
  {
    icon: <BoltIcon />, name: "Automotive Core Tools", subItems: [
      { name: "APQP Projects", path: "/operations/apqp" },
      { name: "PPAP Submission", path: "/operations/ppap" },
      { name: "DFMEA / PFMEA", path: "/operations/fmea" },
      { name: "Control Plan", path: "/operations/control-plan" },
      { name: "MSA", path: "/operations/msa" },
      { name: "SPC & Capability", path: "/operations/spc" },
    ]
  },
  {
    icon: <PlugInIcon />, name: "Operational Control", subItems: [
      { name: "Traceability", path: "/operations/traceability" },
      { name: "Engineering / 4M Change", path: "/operations/change-management" },
      { name: "Calibration", path: "/operations/calibration" },
      { name: "Maintenance & TPM", path: "/operations/maintenance" },
    ]
  },
  {
    icon: <GroupIcon />, name: "Assurance & Excellence", subItems: [
      { name: "Audit Programme", path: "/audits" },
      { name: "Layered Process Audit", path: "/operations/layered-audit" },
      { name: "Training & Competency", path: "/operations/training" },
      { name: "Kaizen & Cost Reduction", path: "/operations/kaizen" },
      { name: "Environment & Safety", path: "/operations/ehs" },
    ]
  },
  {
    icon: <DocsIcon />, name: "Document Control", subItems: [
      { name: "Controlled Documents", path: "/documents" },
      { name: "Level 1 — Manuals", path: "/documents?level=L1" },
      { name: "Level 2 — Procedures", path: "/documents?level=SOP" },
      { name: "Level 3 — Work Instructions", path: "/documents?level=WI" },
      { name: "Level 4 — Forms", path: "/documents?level=FRM" },
    ]
  },
  { icon: <DocsIcon />, name: "Digital Manufacturing", path: "/digital-manufacturing" },
  { icon: <UserCircleIcon />, name: "System Administration", path: "/system-administration" },
];
