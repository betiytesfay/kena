import type { Metadata } from "next";
import { redirect } from "next/navigation";
import AdminSignIn from "@/components/AdminSignIn";
import { getCurrentStaff } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const metadata: Metadata = {
    title: "Staff sign in | Kena",
    robots: { index: false, follow: false },
};

export default async function StaffSignInPage() {
    const user = await getCurrentStaff();
    if (user) redirect("/admin");
    return <AdminSignIn />;
}
