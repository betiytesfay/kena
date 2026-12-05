import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import AdminPortal from "@/components/AdminPortal";
import { getCurrentStaff } from "@/lib/auth";

export const metadata: Metadata = {
    title: "Kena support dashboard",
    robots: { index: false, follow: false },
};

async function AdminGate() {
    let user = null;
    try {
        user = await getCurrentStaff();
    } catch {
        user = null;
    }
    if (!user) redirect("/admin/sign-in");
    return <AdminPortal user={user} />;
}

export default function AdminPage() {
    return (
        <Suspense fallback={<main className="staff-page"><div className="eyebrow">...</div></main>}>
            <AdminGate />
        </Suspense>
    );
}
