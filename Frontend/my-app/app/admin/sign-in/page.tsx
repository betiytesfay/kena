import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import AdminSignIn from "@/components/AdminSignIn";
import { getCurrentStaff } from "@/lib/auth";

export const metadata: Metadata = {
    title: "Staff sign in | Kena",
    robots: { index: false, follow: false },
};

async function StaffSignInGate() {
    let user = null;
    try {
        user = await getCurrentStaff();
    } catch {
        user = null;
    }
    if (user) redirect("/admin");
    return <AdminSignIn />;
}

export default function StaffSignInPage() {
    return (
        <Suspense fallback={<main className="staff-page"><div className="eyebrow">...</div></main>}>
            <StaffSignInGate />
        </Suspense>
    );
}
