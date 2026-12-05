"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import Link from "next/link";

interface StaffUser {
    id: string;
    email: string;
    displayName: string;
    role: "admin" | "support_staff";
}

interface StoryRecord {
    id: string;
    survivor_id: string;
    incident_time_amount: number | null;
    incident_time_unit: "days" | "months" | null;
    description: string | null;
    audio_url: string | null;
    urgency: "low" | "medium" | "high" | "emergency";
    status: "submitted" | "under_review" | "referred" | "closed";
    is_public_story: boolean;
    moderation_status: "pending" | "approved" | "rejected";
    referred_support_id: string | null;
    contacted: boolean;
    contacted_at: string | null;
    preferred_language: string;
    preferred_contact_method: string;
    safe_to_contact: boolean;
    consent_given: boolean;
    survivor_phone: string | null;
    survivor_location: string | null;
    created_at: string;
}

interface SupportOption {
    id: string;
    name_en: string;
    name_am: string;
    city: string;
    region: string;
    phone: string | null;
    service_type: string;
}

interface CompanyOption {
    id: string;
    organization_name_en: string;
    organization_name_am: string;
    region: string;
    city: string;
    phone: string | null;
    verified: boolean;
}

export default function SupportPortalPage() {
    const [staff, setStaff] = useState<StaffUser | null>(null);
    const [checkingAuth, setCheckingAuth] = useState(true);
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [loginError, setLoginError] = useState("");
    const [loggingIn, setLoggingIn] = useState(false);

    const [stories, setStories] = useState<StoryRecord[]>([]);
    const [services, setServices] = useState<SupportOption[]>([]);
    const [companies, setCompanies] = useState<CompanyOption[]>([]);
    const [activeTab, setActiveTab] = useState<"reports" | "services">("reports");
    const [statusFilter, setStatusFilter] = useState<string>("all");
    const [loadingData, setLoadingData] = useState(false);
    const [actionMessage, setActionMessage] = useState("");
    const [notifOpen, setNotifOpen] = useState(false);

    const newReports = stories.filter((s) => s.status === "submitted");

    const [orgNameAm, setOrgNameAm] = useState("");
    const [orgNameEn, setOrgNameEn] = useState("");
    const [orgRegion, setOrgRegion] = useState("Addis Ababa");
    const [orgCity, setOrgCity] = useState("Addis Ababa");
    const [orgPhone, setOrgPhone] = useState("");

    const [svcCompanyId, setSvcCompanyId] = useState("");
    const [svcType, setSvcType] = useState("psychosocial");
    const [svcNameAm, setSvcNameAm] = useState("");
    const [svcNameEn, setSvcNameEn] = useState("");
    const [svcRegion, setSvcRegion] = useState("Addis Ababa");
    const [svcCity, setSvcCity] = useState("Addis Ababa");
    const [svcPhone, setSvcPhone] = useState("");
    const [svcHours, setSvcHours] = useState("24/7");
    const [svcIs247, setSvcIs247] = useState(true);

    const loadDashboard = useCallback(async (filter: string) => {
        await Promise.resolve();
        setLoadingData(true);
        try {
            const qs = filter !== "all" ? `?status=${encodeURIComponent(filter)}` : "";
            const [storiesRes, supportRes, companiesRes] = await Promise.all([
                fetch(`/api/v1/stories${qs}`, { credentials: "include" }),
                fetch("/api/v1/support", { credentials: "include" }),
                fetch("/api/v1/companies", { credentials: "include" }),
            ]);
            if (storiesRes.ok) {
                const sData = await storiesRes.json();
                setStories(sData.stories || []);
            }
            if (supportRes.ok) {
                const spData = await supportRes.json();
                setServices(spData.services || []);
            }
            if (companiesRes.ok) {
                const cData = await companiesRes.json();
                const list = cData.companies || [];
                setCompanies(list);
                if (list[0]?.id) setSvcCompanyId((prev) => prev || list[0].id);
            }
        } finally {
            setLoadingData(false);
        }
    }, []);

    useEffect(() => {
        let active = true;
        (async () => {
            try {
                const res = await fetch("/api/v1/auth/me", { credentials: "include" });
                if (res.ok && active) {
                    const data = await res.json();
                    setStaff(data.staff);
                }
            } finally {
                if (active) setCheckingAuth(false);
            }
        })();
        return () => {
            active = false;
        };
    }, []);

    useEffect(() => {
        if (!staff) return;
        const timer = setTimeout(() => {
            void loadDashboard(statusFilter);
        }, 0);
        return () => clearTimeout(timer);
    }, [staff, statusFilter, loadDashboard]);

    const handleLogin = async (e: FormEvent) => {
        e.preventDefault();
        setLoginError("");
        setLoggingIn(true);
        try {
            const res = await fetch("/api/v1/auth/login", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                credentials: "include",
                body: JSON.stringify({ email: email.trim(), password }),
            });
            const data = await res.json();
            if (!res.ok) {
                setLoginError(data.error || "Sign in failed.");
                return;
            }
            setStaff(data.staff);
            setPassword("");
        } catch {
            setLoginError("Could not reach the server.");
        } finally {
            setLoggingIn(false);
        }
    };

    const handleLogout = async () => {
        await fetch("/api/v1/auth/logout", { method: "POST", credentials: "include" });
        setStaff(null);
        setStories([]);
    };

    const handleUpdateStory = async (
        storyId: string,
        updates: { status?: string; referredSupportId?: string; moderationStatus?: string; contacted?: boolean },
    ) => {
        setActionMessage("");
        const res = await fetch(`/api/v1/stories/${storyId}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            body: JSON.stringify(updates),
        });
        if (res.ok) {
            setActionMessage("Case updated.");
            await loadDashboard(statusFilter);
        } else {
            const err = await res.json().catch(() => ({}));
            setActionMessage(err.error || "Update failed.");
        }
    };

    const handleCreateCompany = async (e: FormEvent) => {
        e.preventDefault();
        setActionMessage("");
        const res = await fetch("/api/v1/companies", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            body: JSON.stringify({
                organizationNameAm: orgNameAm.trim(),
                organizationNameEn: orgNameEn.trim(),
                region: orgRegion.trim(),
                city: orgCity.trim(),
                phone: orgPhone.trim() || null,
            }),
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok) {
            setOrgNameAm("");
            setOrgNameEn("");
            setOrgPhone("");
            setSvcCompanyId(data.company?.id || "");
            setActionMessage("Organization added.");
            await loadDashboard(statusFilter);
        } else {
            setActionMessage(data.error || "Failed to add organization.");
        }
    };

    const handleVerifyCompany = async (id: string) => {
        const res = await fetch(`/api/v1/companies/${id}/verify`, {
            method: "PATCH",
            credentials: "include",
        });
        if (res.ok) {
            setActionMessage("Organization verified.");
            await loadDashboard(statusFilter);
        }
    };

    const handleCreateService = async (e: FormEvent) => {
        e.preventDefault();
        setActionMessage("");
        const res = await fetch("/api/v1/support", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            body: JSON.stringify({
                companyContactId: svcCompanyId,
                serviceType: svcType,
                nameAm: svcNameAm.trim(),
                nameEn: svcNameEn.trim(),
                region: svcRegion.trim(),
                city: svcCity.trim(),
                phone: svcPhone.trim() || null,
                hours: svcHours.trim() || null,
                is247: svcIs247,
            }),
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok) {
            setSvcNameAm("");
            setSvcNameEn("");
            setSvcPhone("");
            setActionMessage("Support service added.");
            await loadDashboard(statusFilter);
        } else {
            setActionMessage(data.error || "Failed to add support service.");
        }
    };

    if (checkingAuth) {
        return (
            <main className="decoy-screen">
                <div className="report-card" style={{ maxWidth: "420px", textAlign: "center" }}>
                    <p>በመፈተሽ ላይ...</p>
                </div>
            </main>
        );
    }

    if (!staff) {
        return (
            <main className="decoy-screen">
                <div className="report-card" style={{ maxWidth: "430px", width: "100%" }}>
                    <div className="eyebrow">የቀና የባለሙያ መግቢያ</div>
                    <h1 className="page-title" style={{ fontSize: "1.65rem" }}>የድጋፍ ባለሙያ መግቢያ</h1>
                    <p className="page-subtitle" style={{ marginBottom: "20px" }}>
                        ሚስጥራዊ ጥቆማዎችን ለመመልከት በተፈቀደለት የባለሙያ መለያ ይግቡ።
                    </p>

                    <form onSubmit={handleLogin}>
                        <div className="form-group">
                            <label htmlFor="staff-email">ኢሜይል</label>
                            <input
                                id="staff-email"
                                className="form-control"
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="admin@kena.org"
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="staff-password">የይለፍ ቃል</label>
                            <input
                                id="staff-password"
                                className="form-control"
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="••••••••"
                                required
                            />
                        </div>

                        <div className="privacy-box" style={{ marginBottom: "14px", padding: "12px 14px", fontSize: "0.86rem" }}>
                            <div>
                                <strong style={{ display: "block", marginBottom: "4px" }}>ለሙከራ ለመግባት ይህን ይጠቀሙ፦</strong>
                                <div>ኢሜይል: <code>admin@kena.org</code></div>
                                <div>የይለፍ ቃል: <code>KenaAdmin2026!</code></div>
                            </div>
                        </div>

                        {loginError && <div className="error-banner" role="alert">{loginError}</div>}

                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", marginTop: "12px" }}>
                            <Link href="/" style={{ textDecoration: "underline", color: "var(--text-secondary)", fontSize: "0.9rem" }}>
                                ← ወደ ዋና ገጽ
                            </Link>
                            <button type="submit" className="primary-btn" disabled={loggingIn}>
                                {loggingIn ? "በመግባት ላይ..." : "ግባ"}
                            </button>
                        </div>
                    </form>
                </div>
            </main>
        );
    }

    return (
        <div className="app-shell">
            <header className="topbar">
                <div className="brand">
                    <div className="brand-circle">ቀ</div>
                    <div className="brand-text">
                        <h1>የቀና ድጋፍ ማዕከል</h1>
                        <span>{staff.displayName} ({staff.role === "admin" ? "አስተዳዳሪ" : "ባለሙያ"})</span>
                    </div>
                </div>
                <div className="topbar-actions" style={{ position: "relative" }}>
                    <button
                        type="button"
                        className="icon-btn"
                        style={{ position: "relative" }}
                        onClick={() => setNotifOpen((prev) => !prev)}
                        aria-label="ማሳወቂያዎች"
                        title="አዲስ ጥቆማዎች"
                    >
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                            <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                        </svg>
                        {newReports.length > 0 && (
                            <span
                                style={{
                                    position: "absolute",
                                    top: "-4px",
                                    right: "-4px",
                                    background: "#c2413b",
                                    color: "#fff",
                                    fontSize: "0.7rem",
                                    fontWeight: 700,
                                    borderRadius: "999px",
                                    minWidth: "18px",
                                    height: "18px",
                                    display: "grid",
                                    placeItems: "center",
                                    padding: "0 4px",
                                }}
                            >
                                {newReports.length}
                            </span>
                        )}
                    </button>

                    {notifOpen && (
                        <div
                            style={{
                                position: "absolute",
                                top: "46px",
                                right: "140px",
                                width: "260px",
                                background: "var(--bg-surface)",
                                border: "1px solid var(--border-strong)",
                                borderRadius: "12px",
                                boxShadow: "var(--shadow-md)",
                                padding: "12px",
                                zIndex: 60,
                            }}
                        >
                            <strong style={{ display: "block", marginBottom: "8px", fontSize: "0.88rem" }}>
                                አዲስ ጥቆማዎች ({newReports.length})
                            </strong>
                            {newReports.length === 0 ? (
                                <p style={{ fontSize: "0.82rem", color: "var(--text-secondary)" }}>አዲስ ጥቆማ የለም።</p>
                            ) : (
                                <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                                    {newReports.slice(0, 4).map((nr) => (
                                        <button
                                            key={nr.id}
                                            type="button"
                                            className="secondary-btn"
                                            style={{ textAlign: "left", padding: "8px 10px", fontSize: "0.8rem" }}
                                            onClick={() => {
                                                setActiveTab("reports");
                                                setStatusFilter("submitted");
                                                setNotifOpen(false);
                                            }}
                                        >
                                            {nr.description ? nr.description.slice(0, 40) : "የድምጽ ጥቆማ"}...
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}

                    <Link href="/" className="secondary-btn">ዋና ገጽ</Link>
                    <button type="button" className="exit-btn" onClick={handleLogout}>
                        ውጣ
                    </button>
                </div>
            </header>

            <div className="workspace">
                <aside className="sidebar">
                    <nav className="nav-list" aria-label="የአስተዳዳሪ ዝርዝር">
                        <button
                            type="button"
                            className={`nav-item ${activeTab === "reports" ? "active" : ""}`}
                            onClick={() => setActiveTab("reports")}
                        >
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                                <polyline points="14 2 14 8 20 8" />
                            </svg>
                            <span>የቀረቡ ጥቆማዎች</span>
                        </button>

                        {staff.role === "admin" && (
                            <button
                                type="button"
                                className={`nav-item ${activeTab === "services" ? "active" : ""}`}
                                onClick={() => setActiveTab("services")}
                            >
                                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                                    <circle cx="12" cy="10" r="3" />
                                </svg>
                                <span>ተቋማት እና አገልግሎቶች</span>
                            </button>
                        )}
                    </nav>

                    <button
                        type="button"
                        className="nav-item"
                        onClick={handleLogout}
                        style={{ borderTop: "1px solid var(--border)", paddingTop: "14px", borderRadius: 0 }}
                    >
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                            <polyline points="16 17 21 12 16 7" />
                            <line x1="21" y1="12" x2="9" y2="12" />
                        </svg>
                        <span>ውጣ</span>
                    </button>
                </aside>

                <main className="main-content">
                    <div className="admin-header">
                        <div>
                            <div className="eyebrow">ሚስጥራዊ የጉዳይ መከታተያ</div>
                            <h2 className="page-title" style={{ marginBottom: "4px" }}>
                                {activeTab === "services" ? "ተቋማት እና የድጋፍ አገልግሎቶች" : "የቀረቡ ጥቆማዎች"}
                            </h2>
                            <p className="page-subtitle" style={{ marginBottom: 0 }}>
                                የተጎጂዎች ስልክ ቁጥር የሚታየው ፈቃድ ከሰጡ ብቻ ነው።
                            </p>
                        </div>
                        <button type="button" className="secondary-btn" onClick={() => loadDashboard(statusFilter)}>
                            አድስ
                        </button>
                    </div>

                {activeTab === "reports" && (
                    <div className="filter-pills">
                        {[
                            { key: "all", label: "ሁሉም" },
                            { key: "submitted", label: "የቀረበ" },
                            { key: "under_review", label: "በምርመራ ላይ" },
                            { key: "referred", label: "ተላልፏል" },
                            { key: "closed", label: "ተዘግቷል" },
                        ].map((st) => (
                            <button
                                key={st.key}
                                type="button"
                                className={`pill ${statusFilter === st.key ? "active" : ""}`}
                                onClick={() => setStatusFilter(st.key)}
                            >
                                {st.label}
                            </button>
                        ))}
                    </div>
                )}

                {actionMessage && (
                    <div className="privacy-box" style={{ marginBottom: "16px", padding: "12px 16px" }}>
                        <span>{actionMessage}</span>
                    </div>
                )}

                {activeTab === "services" && staff.role === "admin" ? (
                    <div style={{ display: "grid", gap: "20px" }}>
                        <div className="home-grid">
                            <form className="report-card" onSubmit={handleCreateCompany}>
                                <h3 style={{ marginBottom: "14px" }}>Add Partner Organization</h3>
                                <div className="form-group">
                                    <label>Organization Name (Amharic)</label>
                                    <input className="form-control" value={orgNameAm} onChange={(e) => setOrgNameAm(e.target.value)} required />
                                </div>
                                <div className="form-group">
                                    <label>Organization Name (English)</label>
                                    <input className="form-control" value={orgNameEn} onChange={(e) => setOrgNameEn(e.target.value)} required />
                                </div>
                                <div className="form-group">
                                    <label>Region</label>
                                    <input className="form-control" value={orgRegion} onChange={(e) => setOrgRegion(e.target.value)} required />
                                </div>
                                <div className="form-group">
                                    <label>City</label>
                                    <input className="form-control" value={orgCity} onChange={(e) => setOrgCity(e.target.value)} required />
                                </div>
                                <div className="form-group">
                                    <label>Phone (+251... or shortcode)</label>
                                    <input className="form-control" value={orgPhone} onChange={(e) => setOrgPhone(e.target.value)} placeholder="+251115507774" />
                                </div>
                                <button type="submit" className="primary-btn" style={{ width: "100%" }}>
                                    + Add Organization
                                </button>
                            </form>

                            <form className="report-card" onSubmit={handleCreateService}>
                                <h3 style={{ marginBottom: "14px" }}>Add Support Service (Psychiatrist, Police, Legal...)</h3>
                                <div className="form-group">
                                    <label>Organization</label>
                                    <select className="form-control" value={svcCompanyId} onChange={(e) => setSvcCompanyId(e.target.value)} required>
                                        {companies.map((c) => (
                                            <option key={c.id} value={c.id}>
                                                {c.organization_name_en}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div className="form-group">
                                    <label>Service Type</label>
                                    <select className="form-control" value={svcType} onChange={(e) => setSvcType(e.target.value)}>
                                        <option value="psychosocial">Psychosocial / Psychiatrist</option>
                                        <option value="police">Police</option>
                                        <option value="legal">Legal Aid</option>
                                        <option value="healthcare">Healthcare / One-Stop Center</option>
                                        <option value="shelter">Safe Shelter</option>
                                        <option value="hotline">Hotline</option>
                                    </select>
                                </div>
                                <div className="form-group">
                                    <label>Service Name (Amharic)</label>
                                    <input className="form-control" value={svcNameAm} onChange={(e) => setSvcNameAm(e.target.value)} required />
                                </div>
                                <div className="form-group">
                                    <label>Service Name (English)</label>
                                    <input className="form-control" value={svcNameEn} onChange={(e) => setSvcNameEn(e.target.value)} required />
                                </div>
                                <div className="form-group">
                                    <label>Region & City</label>
                                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                                        <input className="form-control" value={svcRegion} onChange={(e) => setSvcRegion(e.target.value)} placeholder="Region" required />
                                        <input className="form-control" value={svcCity} onChange={(e) => setSvcCity(e.target.value)} placeholder="City" required />
                                    </div>
                                </div>
                                <div className="form-group">
                                    <label>Phone & Hours</label>
                                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                                        <input className="form-control" value={svcPhone} onChange={(e) => setSvcPhone(e.target.value)} placeholder="+251... or 991" />
                                        <input className="form-control" value={svcHours} onChange={(e) => setSvcHours(e.target.value)} placeholder="24/7" />
                                    </div>
                                </div>
                                <label className="checkbox-row" style={{ marginBottom: "14px" }}>
                                    <input type="checkbox" checked={svcIs247} onChange={(e) => setSvcIs247(e.target.checked)} />
                                    <span>Open 24/7</span>
                                </label>
                                <button type="submit" className="primary-btn" style={{ width: "100%" }}>
                                    + Add Support Service
                                </button>
                            </form>
                        </div>

                        <div className="table-card">
                            <div className="table-toolbar">
                                <h3>Partner Organizations ({companies.length})</h3>
                            </div>
                            <div className="table-wrap">
                                <table>
                                    <thead>
                                        <tr>
                                            <th>Organization</th>
                                            <th>Location</th>
                                            <th>Phone</th>
                                            <th>Verified</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {companies.map((c) => (
                                            <tr key={c.id}>
                                                <td>
                                                    <strong>{c.organization_name_en}</strong>
                                                    <div style={{ fontSize: "0.82rem", color: "var(--text-secondary)" }}>{c.organization_name_am}</div>
                                                </td>
                                                <td>{c.city}, {c.region}</td>
                                                <td>{c.phone || "-"}</td>
                                                <td>
                                                    {c.verified ? (
                                                        <span className="status-pill">Verified</span>
                                                    ) : (
                                                        <button type="button" className="secondary-btn" onClick={() => handleVerifyCompany(c.id)}>
                                                            Verify
                                                        </button>
                                                    )}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                ) : (

                <div className="table-card">
                    <div className="table-wrap" style={{ overflowX: "auto" }}>
                        <table style={{ minWidth: "980px" }}>
                            <thead>
                                <tr>
                                    <th>ቀን / ጊዜ</th>
                                    <th>ታሪክ</th>
                                    <th>አካባቢ እና ስልክ</th>
                                    <th>ተደውሏል?</th>
                                    <th>ሁኔታ</th>
                                    <th>ወደ አገልግሎት አስተላልፍ</th>
                                </tr>
                            </thead>
                            <tbody>
                                {loadingData ? (
                                    <tr>
                                        <td colSpan={6}>በመጫን ላይ...</td>
                                    </tr>
                                ) : stories.length === 0 ? (
                                    <tr>
                                        <td colSpan={6}>ምንም ጥቆማ አልተገኘም።</td>
                                    </tr>
                                ) : (
                                    stories.map((s) => (
                                        <tr key={s.id}>
                                            <td style={{ whiteSpace: "nowrap", fontSize: "0.85rem" }}>
                                                <div>{new Date(s.created_at).toLocaleDateString()}</div>
                                                {s.incident_time_amount && (
                                                    <small style={{ color: "var(--text-secondary)" }}>
                                                        {s.incident_time_amount} {s.incident_time_unit} ago
                                                    </small>
                                                )}
                                            </td>
                                            <td style={{ maxWidth: "340px" }}>
                                                <div style={{ fontSize: "0.9rem", lineHeight: 1.45 }}>
                                                    {s.description || <em>(Audio only)</em>}
                                                </div>
                                                {s.audio_url && (
                                                    <audio controls src={s.audio_url} style={{ marginTop: "8px", maxWidth: "240px" }} />
                                                )}
                                            </td>
                                            <td style={{ fontSize: "0.85rem" }}>
                                                <div><strong>አካባቢ:</strong> {s.survivor_location || "አልተገለጸም"}</div>
                                                <div style={{ marginTop: "4px", display: "flex", flexWrap: "wrap", gap: "6px" }}>
                                                    <span className="status-pill">
                                                        የስልክ ፈቃድ: {s.consent_given && s.safe_to_contact ? "አዎ" : "አይ"}
                                                    </span>
                                                    <span className="status-pill">
                                                        ምርጫ: {s.preferred_contact_method || "የለም"}
                                                    </span>
                                                </div>
                                                <div style={{ color: "var(--text-secondary)", marginTop: "4px" }}>
                                                    {s.safe_to_contact && s.survivor_phone
                                                        ? `ስልክ: ${s.survivor_phone}`
                                                        : "ስልክ አልተሰጠም"}
                                                </div>
                                            </td>
                                            <td style={{ whiteSpace: "nowrap" }}>
                                                <button
                                                    type="button"
                                                    className={s.contacted ? "primary-btn" : "secondary-btn"}
                                                    style={{ padding: "6px 12px", fontSize: "0.82rem" }}
                                                    onClick={() => handleUpdateStory(s.id, { contacted: !s.contacted })}
                                                >
                                                    {s.contacted ? "ተደውሏል ✓" : "ተደውሏል በል"}
                                                </button>
                                                {s.contacted_at && (
                                                    <div style={{ fontSize: "0.75rem", color: "var(--text-secondary)", marginTop: "4px" }}>
                                                        {new Date(s.contacted_at).toLocaleDateString()}
                                                    </div>
                                                )}
                                            </td>
                                            <td style={{ minWidth: "150px" }}>
                                                <select
                                                    className="form-control"
                                                    value={s.status}
                                                    onChange={(e) => handleUpdateStory(s.id, { status: e.target.value })}
                                                >
                                                    <option value="submitted">የቀረበ</option>
                                                    <option value="under_review">በምርመራ ላይ</option>
                                                    <option value="referred">ተላልፏል</option>
                                                    <option value="closed">ተዘግቷል</option>
                                                </select>
                                            </td>
                                            <td>
                                                <select
                                                    className="form-control"
                                                    value={s.referred_support_id || ""}
                                                    onChange={(e) => {
                                                        if (e.target.value) {
                                                            handleUpdateStory(s.id, {
                                                                referredSupportId: e.target.value,
                                                                status: "referred",
                                                            });
                                                        }
                                                    }}
                                                >
                                                    <option value="">አገልግሎት ይምረጡ...</option>
                                                    {services.map((sp) => (
                                                        <option key={sp.id} value={sp.id}>
                                                            {sp.name_am || sp.name_en} ({sp.city})
                                                        </option>
                                                    ))}
                                                </select>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
                )}
                </main>
            </div>
        </div>
    );
}
