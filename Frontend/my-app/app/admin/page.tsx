import type { Metadata } from "next";
import { redirect } from "next/navigation";
import AdminPortal from "@/components/AdminPortal";
import { getCurrentStaff } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const metadata: Metadata = {
    title: "Kena support dashboard",
    robots: { index: false, follow: false },
};

export default async function AdminPage() {
    const user = await getCurrentStaff();
    if (!user) redirect("/admin/sign-in");
    return <AdminPortal user={user} />;
}
