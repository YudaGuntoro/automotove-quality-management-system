import SignInPage from "@/cmms/SignInPage";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Sign In | Automotive Quality Management System (AQMS)",
  description: "Automotive Quality Management System (AQMS) sign in",
};

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default function SignIn() {
  return <SignInPage />;
}
