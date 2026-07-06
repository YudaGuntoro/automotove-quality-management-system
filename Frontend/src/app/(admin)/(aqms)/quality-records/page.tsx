import type { Metadata } from "next";
import RecordsPage from "@/aqms/RecordsPage";
export const metadata: Metadata = { title: "Quality Records | AQMS" };
export default function Page() { return <RecordsPage />; }
