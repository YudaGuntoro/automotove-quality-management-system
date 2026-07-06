import type { Metadata } from "next";
import AqmsDashboardPage from "@/aqms/DashboardPage";

export const metadata: Metadata = {
  title: "AQMS Management Cockpit | Nusakarya",
  description: "Integrated Automotive Quality Management System dashboard",
};

export default function Dashboard() {
  return <AqmsDashboardPage />;
}
