"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import {
    adminText,
    LangCode,
    pageText,
    translations,
} from "@/data/appData";
import { supportServiceTypes } from "@/lib/support";
import type { SupportServiceType } from "@/lib/support";
import type { StaffUser } from "@/lib/auth";
import { usePreferredLanguage } from "@/lib/useLanguage";

interface Referral {
    nameAm: string;
    nameEn: string;
    serviceType: SupportServiceType;
    phone: string | null;
    address: string | null;
    city: string;
    region: string;
    contactPerson: string | null;
    email: string | null;
}

interface Report {
    id: string;
    status: "submitted" | "under_review" | "referred" | "closed";
    createdAt: string;
    timeAmount: number | null;
    timeUnit: "days" | "months" | null;
    city: string;
    story: string;
    phone: string | null;
    language: LangCode;
    assignedStaff: string | null;
    referredSupportId: string | null;
    isPublicStory: boolean;
    moderationStatus: "pending" | "approved" | "rejected";
    referral: Referral | null;
}

interface SupportContact {
    id: string;
    companyContactId: string;
    serviceType: SupportServiceType;
    nameAm: string;
    nameEn: string;
    descriptionAm: string | null;
    descriptionEn: string | null;
    region: string;
    city: string;
    address: string | null;
    phone: string | null;
    isActive: boolean;
    organizationNameAm: string;
    organizationNameEn: string;
    contactPerson: string | null;
    email: string | null;
    verified: boolean;
}

interface DashboardData {
    user: { displayName: string; role: StaffUser["role"] };
    reports: Report[];
    contacts: SupportContact[];
}

type ContactDraft = {
    organizationNameAm: string;
    organizationNameEn: string;
    contactPerson: string;
    phone: string;
    email: string;
    address: string;
    region: string;
    city: string;
    serviceType: SupportServiceType;
    descriptionAm: string;
    descriptionEn: string;
    verified: boolean;
    isActive: boolean;
};

const emptyContact: ContactDraft = {
    organizationNameAm: "",
    organizationNameEn: "",
    contactPerson: "",
    phone: "",
    email: "",
    address: "",
    region: "",
    city: "",
    serviceType: "legal",
    descriptionAm: "",
    descriptionEn: "",
    verified: false,
    isActive: true,
};

const languageLabels: Record<LangCode, string> = {
    am: "አማርኛ",
    om: "Oromoo",
    ti: "ትግርኛ",
    so: "Soomaali",
};

function serviceTextKey(service: SupportServiceType) {
    const keys: Record<SupportServiceType, keyof typeof adminText.am> = {
        legal: "serviceLegal",
        healthcare: "serviceHealth",
        psychosocial: "servicePsychosocial",
        shelter: "serviceShelter",
        police: "servicePolice",
        hotline: "serviceHotline",
    };
    return keys[service];
}

function localizedName(lang: LangCode, nameAm: string, nameEn: string) {
    return lang === "am" || lang === "ti" ? nameAm : nameEn;
}

export default function AdminPortal({ user }: { user: StaffUser }) {
    const [lang, changeLanguage] = usePreferredLanguage();
    const [darkTheme, setDarkTheme] = useState(false);
    const [dashboard, setDashboard] = useState<DashboardData | null>(null);
    const [tab, setTab] = useState<"reports" | "contacts">("reports");
    const [reportFilter, setReportFilter] = useState<"all" | "public">("all");
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const [reportDrafts, setReportDrafts] = useState<Record<string, { status: Report["status"]; supportId: string }>>({});
    const [contactModalOpen, setContactModalOpen] = useState(false);
    const [editingContactId, setEditingContactId] = useState<string | null>(null);
    const [contactDraft, setContactDraft] = useState<ContactDraft>(emptyContact);
    const [modalError, setModalError] = useState("");

    const copy = adminText[lang];
    const common = translations[lang];
    const pageCopy = pageText[lang];
    const isAdmin = user.role === "admin";

    useEffect(() => {
        document.documentElement.setAttribute("data-theme", darkTheme ? "dark" : "light");
    }, [darkTheme]);

    const applyDashboard = useCallback((result: DashboardData) => {
        setDashboard(result);
        setReportDrafts(
            Object.fromEntries(
                result.reports.map((report) => [
                    report.id,
                    {
                        status: report.status,
                        supportId: report.referredSupportId ?? "",
                    },
                ]),
            ),
        );
        setError("");
    }, []);

    const loadDashboard = useCallback(async () => {
        try {
            const response = await fetch("/api/admin/dashboard", { cache: "no-store" });
            if (response.status === 401) {
                window.location.replace("/admin/sign-in");
                return;
            }
            if (!response.ok) throw new Error(copy.loadError);
            const result = await response.json() as DashboardData;
            applyDashboard(result);
        } catch {
            setError(copy.loadError);
        } finally {
            setLoading(false);
        }
    }, [applyDashboard, copy.loadError]);

    useEffect(() => {
        let active = true;
        fetch("/api/admin/dashboard", { cache: "no-store" })
            .then(async (response) => {
                if (response.status === 401) {
                    window.location.replace("/admin/sign-in");
                    return null;
                }
                if (!response.ok) throw new Error("loadError");
                return response.json() as Promise<DashboardData>;
            })
            .then((result) => {
                if (active && result) applyDashboard(result);
            })
            .catch(() => {
                if (active) setError(copy.loadError);
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => {
            active = false;
        };
    }, [applyDashboard, copy.loadError]);

    const handleLogout = async () => {
        try {
            const response = await fetch("/api/auth/logout", { method: "POST" });
            if (!response.ok) throw new Error("Could not sign out.");
            window.location.replace("/admin/sign-in");
        } catch {
            setError(copy.saveError);
        }
    };

    const saveReportDecision = async (event: FormEvent<HTMLFormElement>, report: Report) => {
        event.preventDefault();
        const draft = reportDrafts[report.id] ?? {
            status: report.status,
            supportId: report.referredSupportId ?? "",
        };
        const status = draft.status;
        const referredSupportId = draft.supportId || null;
        if (status === "referred" && !referredSupportId) {
            setError(copy.chooseContact);
            return;
        }

        setSaving(true);
        setError("");
        setNotice("");
        try {
            const response = await fetch(`/api/admin/reports/${report.id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ status, referredSupportId }),
            });
            if (!response.ok) {
                const payload = await response.json().catch(() => null) as { error?: string } | null;
                throw new Error(payload?.error || copy.saveError);
            }
            await loadDashboard();
            setNotice(copy.savedSuccess);
        } catch (err) {
            setError(err instanceof Error && err.message ? err.message : copy.saveError);
        } finally {
            setSaving(false);
        }
    };

    const moderateStory = async (report: Report, moderationStatus: "approved" | "rejected") => {
        setSaving(true);
        setError("");
        setNotice("");
        try {
            const response = await fetch(`/api/admin/reports/${report.id}/moderation`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ moderationStatus }),
            });
            if (!response.ok) throw new Error(copy.saveError);
            await loadDashboard();
            setNotice(copy.moderationSaved);
        } catch {
            setError(copy.saveError);
        } finally {
            setSaving(false);
        }
    };

    const openNewContact = () => {
        setEditingContactId(null);
        setContactDraft(emptyContact);
        setModalError("");
        setContactModalOpen(true);
    };

    const openEditContact = (contact: SupportContact) => {
        setEditingContactId(contact.id);
        setContactDraft({
            organizationNameAm: contact.organizationNameAm,
            organizationNameEn: contact.organizationNameEn,
            contactPerson: contact.contactPerson ?? "",
            phone: contact.phone ?? "",
            email: contact.email ?? "",
            address: contact.address ?? "",
            region: contact.region,
            city: contact.city,
            serviceType: contact.serviceType,
            descriptionAm: contact.descriptionAm ?? "",
            descriptionEn: contact.descriptionEn ?? "",
            verified: contact.verified,
            isActive: contact.isActive,
        });
        setModalError("");
        setContactModalOpen(true);
    };

    const saveContact = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setSaving(true);
        setError("");
        setModalError("");
        setNotice("");
        try {
            const response = await fetch(
                editingContactId ? `/api/admin/contacts/${editingContactId}` : "/api/admin/contacts",
                {
                    method: editingContactId ? "PUT" : "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(contactDraft),
                },
            );
            if (!response.ok) {
                const payload = await response.json().catch(() => null) as { error?: string } | null;
                throw new Error(payload?.error || copy.saveError);
            }
            setContactModalOpen(false);
            await loadDashboard();
            setNotice(copy.contactSaved);
        } catch (err) {
            setModalError(err instanceof Error && err.message ? err.message : copy.saveError);
        } finally {
            setSaving(false);
        }
    };

    const deactivateContact = async (contact: SupportContact) => {
        if (!window.confirm(copy.confirmRemove)) return;
        setSaving(true);
        setError("");
        setNotice("");
        try {
            const response = await fetch(`/api/admin/contacts/${contact.id}`, { method: "DELETE" });
            if (!response.ok) throw new Error(copy.saveError);
            await loadDashboard();
            setNotice(copy.contactRemoved);
        } catch {
            setError(copy.saveError);
        } finally {
            setSaving(false);
        }
    };

    const statusLabels = {
        submitted: copy.statusSubmitted,
        under_review: copy.statusReview,
        referred: copy.statusReferred,
        closed: copy.statusClosed,
    };
    const activeVerifiedContacts = dashboard?.contacts.filter((contact) => contact.isActive && contact.verified) ?? [];
    const reports = dashboard?.reports ?? [];
    const visibleReports = reportFilter === "public"
        ? reports.filter((report) => report.isPublicStory)
        : reports;
    const contacts = dashboard?.contacts ?? [];
    const pendingCount = reports.filter((report) => report.status === "submitted" || report.status === "under_review").length;
    const referredCount = reports.filter((report) => report.status === "referred").length;
    const closedCount = reports.filter((report) => report.status === "closed").length;

    if (loading) {
        return <main className="staff-page"><div className="eyebrow">{copy.loading}</div></main>;
    }

    return (
        <main className="admin-portal">
            <header className="admin-portal-header">
                <div>
                    <div className="staff-brand">{common.brandTitle}</div>
                    <h1 className="page-title">{copy.dashboard}</h1>
                    <p className="page-subtitle">{copy.welcome}, {user.displayName}</p>
                </div>
                <div className="admin-header-actions">
                    <select
                        className="lang-select"
                        value={lang}
                        onChange={(event) => changeLanguage(event.target.value as LangCode)}
                        aria-label={common.languageLabel}
                    >
                        <option value="am">አማርኛ</option>
                        <option value="om">Oromoo</option>
                        <option value="ti">ትግርኛ</option>
                        <option value="so">Soomaali</option>
                    </select>
                    <button
                        type="button"
                        className="icon-btn"
                        onClick={() => setDarkTheme((prev) => !prev)}
                        title={common.themeLabel}
                        aria-label={common.themeLabel}
                    >
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                        </svg>
                    </button>
                    <span className="staff-role-pill">
                        {isAdmin ? copy.adminRole : copy.supportRole}
                    </span>
                    <button className="secondary-btn" type="button" onClick={handleLogout}>{copy.signOut}</button>
                </div>
            </header>

            {error && <div className="error-banner admin-error" role="alert">{error}</div>}
            {notice && <div className="success-banner admin-error" role="status">{notice}</div>}

            <div className="admin-tabs" role="tablist">
                <button
                    type="button"
                    role="tab"
                    aria-selected={tab === "reports"}
                    className={`admin-tab ${tab === "reports" ? "active" : ""}`}
                    onClick={() => setTab("reports")}
                >
                    {copy.reportsTab} ({reports.length})
                </button>
                <button
                    type="button"
                    role="tab"
                    aria-selected={tab === "contacts"}
                    className={`admin-tab ${tab === "contacts" ? "active" : ""}`}
                    onClick={() => setTab("contacts")}
                >
                    {copy.contactsTab} ({contacts.length})
                </button>
            </div>

            {tab === "reports" && (
                <>
                    <div className="stats-grid">
                        <div className="stat-card"><div><small>{copy.total}</small><strong>{reports.length}</strong></div></div>
                        <div className="stat-card"><div><small>{copy.pending}</small><strong>{pendingCount}</strong></div></div>
                        <div className="stat-card"><div><small>{copy.referred}</small><strong>{referredCount}</strong></div></div>
                        <div className="stat-card"><div><small>{copy.closed}</small><strong>{closedCount}</strong></div></div>
                    </div>

                    <div className="filter-pills">
                        <button
                            type="button"
                            className={`pill ${reportFilter === "all" ? "active" : ""}`}
                            onClick={() => setReportFilter("all")}
                        >
                            {copy.filterAllReports} ({reports.length})
                        </button>
                        <button
                            type="button"
                            className={`pill ${reportFilter === "public" ? "active" : ""}`}
                            onClick={() => setReportFilter("public")}
                        >
                            {copy.filterPublicQueue} ({reports.filter((report) => report.isPublicStory).length})
                        </button>
                    </div>

                    {visibleReports.length === 0 && <div className="empty-state">{copy.noReports}</div>}
                    <div className="admin-report-list">
                        {visibleReports.map((report) => {
                            const draft = reportDrafts[report.id] ?? {
                                status: report.status,
                                supportId: report.referredSupportId ?? "",
                            };
                            const selectedCenter = activeVerifiedContacts.find((c) => c.id === draft.supportId) ?? null;

                            return (
                                <article className="admin-report-card" key={report.id}>
                                    <div className="admin-report-heading">
                                        <div>
                                            <span className="status-pill">{statusLabels[report.status]}</span>
                                            <h2>{copy.city}: {report.city || "—"}</h2>
                                        </div>
                                        <time dateTime={report.createdAt}>{new Date(report.createdAt).toLocaleString(lang)}</time>
                                    </div>
                                    <p className="admin-report-story">{report.story}</p>
                                    <div className="admin-report-meta">
                                        <span>
                                            {copy.incidentTime}:{" "}
                                            {report.timeAmount && report.timeUnit
                                                ? `${report.timeAmount} ${report.timeUnit === "days" ? pageCopy.days : pageCopy.months}`
                                                : "—"}
                                        </span>
                                        <span>
                                            {copy.preferredLanguage}: {languageLabels[report.language] ?? report.language}
                                        </span>
                                        {report.phone ? (
                                            <a href={`tel:${report.phone}`}>{copy.callback}: {report.phone}</a>
                                        ) : (
                                            <span>{copy.noCallback}</span>
                                        )}
                                    </div>

                                    {report.referral && (
                                        <div className="admin-referral">
                                            <strong>{localizedName(lang, report.referral.nameAm, report.referral.nameEn)}</strong>
                                            <span>{copy[serviceTextKey(report.referral.serviceType)]}</span>
                                            <span>{report.referral.city}, {report.referral.region}</span>
                                            {report.referral.address && <span>{copy.address}: {report.referral.address}</span>}
                                            {report.referral.contactPerson && <span>{copy.contactPerson}: {report.referral.contactPerson}</span>}
                                            {report.referral.phone && <a href={`tel:${report.referral.phone}`}>{copy.phone}: {report.referral.phone}</a>}
                                            {report.referral.email && <a href={`mailto:${report.referral.email}`}>{report.referral.email}</a>}
                                        </div>
                                    )}

                                    <form className="admin-decision-form" onSubmit={(event) => void saveReportDecision(event, report)}>
                                        <label>
                                            <span>{copy.status}</span>
                                            <select
                                                className="form-control"
                                                name="status"
                                                value={draft.status}
                                                onChange={(event) =>
                                                    setReportDrafts((prev) => ({
                                                        ...prev,
                                                        [report.id]: {
                                                            ...draft,
                                                            status: event.target.value as Report["status"],
                                                        },
                                                    }))
                                                }
                                            >
                                                <option value="submitted">{copy.statusSubmitted}</option>
                                                <option value="under_review">{copy.statusReview}</option>
                                                <option value="referred">{copy.statusReferred}</option>
                                                <option value="closed">{copy.statusClosed}</option>
                                            </select>
                                        </label>
                                        <label>
                                            <span>{copy.decision}</span>
                                            <select
                                                className="form-control"
                                                name="supportId"
                                                value={draft.supportId}
                                                onChange={(event) =>
                                                    setReportDrafts((prev) => ({
                                                        ...prev,
                                                        [report.id]: {
                                                            ...draft,
                                                            supportId: event.target.value,
                                                        },
                                                    }))
                                                }
                                            >
                                                <option value="">{copy.chooseContact}</option>
                                                {activeVerifiedContacts.map((contact) => (
                                                    <option key={contact.id} value={contact.id}>
                                                        {localizedName(lang, contact.nameAm, contact.nameEn)} · {copy[serviceTextKey(contact.serviceType)]} · {contact.city}{contact.phone ? ` · ${contact.phone}` : ""}
                                                    </option>
                                                ))}
                                            </select>
                                        </label>
                                        <button className="primary-btn" type="submit" disabled={saving}>{copy.saveDecision}</button>
                                    </form>

                                    {selectedCenter && (
                                        <div className="admin-referral-preview">
                                            <strong>{copy.selectedCenterDetails}: {localizedName(lang, selectedCenter.nameAm, selectedCenter.nameEn)}</strong>
                                            <span>{copy[serviceTextKey(selectedCenter.serviceType)]}</span>
                                            <span>{copy.city}: {selectedCenter.city}, {selectedCenter.region}</span>
                                            {selectedCenter.address && <span>{copy.address}: {selectedCenter.address}</span>}
                                            {selectedCenter.contactPerson && <span>{copy.contactPerson}: {selectedCenter.contactPerson}</span>}
                                            {selectedCenter.phone && <a href={`tel:${selectedCenter.phone}`}>{copy.phone}: {selectedCenter.phone}</a>}
                                            {selectedCenter.email && <a href={`mailto:${selectedCenter.email}`}>{selectedCenter.email}</a>}
                                        </div>
                                    )}

                                    {report.isPublicStory ? (
                                        <div className="moderation-panel">
                                            <div>
                                                <strong>{copy.publicReview}: </strong>
                                                <span>{report.moderationStatus === "pending"
                                                    ? copy.moderationPending
                                                    : report.moderationStatus === "approved"
                                                        ? copy.moderationApproved
                                                        : copy.moderationRejected}</span>
                                            </div>
                                            {isAdmin && (
                                                <div className="moderation-actions">
                                                    <button
                                                        type="button"
                                                        className="secondary-btn"
                                                        disabled={saving || report.moderationStatus === "approved"}
                                                        onClick={() => void moderateStory(report, "approved")}
                                                    >
                                                        {copy.approveStory}
                                                    </button>
                                                    <button
                                                        type="button"
                                                        className="danger-btn"
                                                        disabled={saving || report.moderationStatus === "rejected"}
                                                        onClick={() => void moderateStory(report, "rejected")}
                                                    >
                                                        {copy.rejectStory}
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    ) : (
                                        <div className="moderation-panel moderation-private">
                                            <span>{copy.publicPrivateNote}</span>
                                        </div>
                                    )}
                                </article>
                            );
                        })}
                    </div>
                </>
            )}

            {tab === "contacts" && (
                <section className="admin-contacts-section">
                    <div className="admin-section-heading">
                        <div>
                            <h2>{copy.contacts}</h2>
                            <p>{copy.referralInfo}</p>
                        </div>
                        {isAdmin && <button className="primary-btn" type="button" onClick={openNewContact}>+ {copy.addContact}</button>}
                    </div>
                    {contacts.length === 0 && <div className="empty-state">{copy.noContacts}</div>}
                    <div className="admin-contact-grid">
                        {contacts.map((contact) => {
                            const description = localizedName(
                                lang,
                                contact.descriptionAm ?? contact.descriptionEn ?? "",
                                contact.descriptionEn ?? contact.descriptionAm ?? "",
                            );
                            return (
                                <article className={`admin-contact-card ${!contact.isActive ? "inactive" : ""}`} key={contact.id}>
                                    <div className="admin-contact-top">
                                        <h3>{localizedName(lang, contact.nameAm, contact.nameEn)}</h3>
                                        <span className={`contact-state ${contact.isActive && contact.verified ? "verified" : ""}`}>
                                            {!contact.isActive ? copy.inactive : contact.verified ? copy.verified : copy.unverified}
                                        </span>
                                    </div>
                                    <p>{copy.serviceType}: {copy[serviceTextKey(contact.serviceType)]}</p>
                                    {description && <p>{description}</p>}
                                    <p>{copy.contactPerson}: {contact.contactPerson || "—"}</p>
                                    <p>{copy.city}: {contact.city}, {contact.region}</p>
                                    {contact.address && <p>{copy.address}: {contact.address}</p>}
                                    {contact.phone && <a href={`tel:${contact.phone}`}>{copy.phone}: {contact.phone}</a>}
                                    {contact.email && <a href={`mailto:${contact.email}`}>{contact.email}</a>}
                                    {isAdmin && (
                                        <div className="admin-contact-actions">
                                            <button type="button" className="secondary-btn" onClick={() => openEditContact(contact)}>{copy.edit}</button>
                                            {contact.isActive && (
                                                <button type="button" className="danger-btn" onClick={() => void deactivateContact(contact)} disabled={saving}>
                                                    {copy.remove}
                                                </button>
                                            )}
                                        </div>
                                    )}
                                </article>
                            );
                        })}
                    </div>
                </section>
            )}

            {contactModalOpen && (
                <div className="modal-backdrop" role="presentation">
                    <section className="modal-box admin-contact-modal" role="dialog" aria-modal="true" aria-labelledby="contact-modal-title">
                        <div className="modal-top">
                            <h2 id="contact-modal-title">{editingContactId ? copy.edit : copy.addContact}</h2>
                            <button type="button" className="icon-btn" onClick={() => setContactModalOpen(false)} aria-label={copy.cancel}>×</button>
                        </div>
                        <form onSubmit={(event) => void saveContact(event)}>
                            <div className="contact-form-grid">
                                <label>{copy.organizationNameAm}
                                    <input className="form-control" value={contactDraft.organizationNameAm} required maxLength={200} onChange={(event) => setContactDraft({ ...contactDraft, organizationNameAm: event.target.value })} />
                                </label>
                                <label>{copy.organizationNameEn}
                                    <input className="form-control" value={contactDraft.organizationNameEn} required maxLength={200} onChange={(event) => setContactDraft({ ...contactDraft, organizationNameEn: event.target.value })} />
                                </label>
                                <label>{copy.contactPerson}
                                    <input className="form-control" value={contactDraft.contactPerson} maxLength={120} onChange={(event) => setContactDraft({ ...contactDraft, contactPerson: event.target.value })} />
                                </label>
                                <label>{copy.phone}
                                    <input className="form-control" type="tel" value={contactDraft.phone} placeholder="+251 9XX XXX XXX" maxLength={20} onChange={(event) => setContactDraft({ ...contactDraft, phone: event.target.value })} />
                                </label>
                                <label>{copy.email}
                                    <input className="form-control" type="email" value={contactDraft.email} maxLength={254} onChange={(event) => setContactDraft({ ...contactDraft, email: event.target.value })} />
                                </label>
                                <label>{copy.serviceType}
                                    <select className="form-control" value={contactDraft.serviceType} onChange={(event) => setContactDraft({ ...contactDraft, serviceType: event.target.value as SupportServiceType })}>
                                        {supportServiceTypes.map((service) => (
                                            <option key={service} value={service}>{copy[serviceTextKey(service)]}</option>
                                        ))}
                                    </select>
                                </label>
                                <label>{copy.region}
                                    <input className="form-control" value={contactDraft.region} required maxLength={120} onChange={(event) => setContactDraft({ ...contactDraft, region: event.target.value })} />
                                </label>
                                <label>{copy.city}
                                    <input className="form-control" value={contactDraft.city} required maxLength={120} onChange={(event) => setContactDraft({ ...contactDraft, city: event.target.value })} />
                                </label>
                                <label className="contact-form-wide">{copy.address}
                                    <input className="form-control" value={contactDraft.address} maxLength={300} onChange={(event) => setContactDraft({ ...contactDraft, address: event.target.value })} />
                                </label>
                                <label>{copy.descriptionAm}
                                    <textarea className="form-control" value={contactDraft.descriptionAm} maxLength={1000} onChange={(event) => setContactDraft({ ...contactDraft, descriptionAm: event.target.value })} />
                                </label>
                                <label>{copy.descriptionEn}
                                    <textarea className="form-control" value={contactDraft.descriptionEn} maxLength={1000} onChange={(event) => setContactDraft({ ...contactDraft, descriptionEn: event.target.value })} />
                                </label>
                            </div>
                            <div className="contact-checkbox-row">
                                <label className="checkbox-row contact-verified-check">
                                    <input type="checkbox" checked={contactDraft.verified} onChange={(event) => setContactDraft({ ...contactDraft, verified: event.target.checked })} />
                                    <span>{copy.verified}</span>
                                </label>
                                {editingContactId && (
                                    <label className="checkbox-row contact-verified-check">
                                        <input type="checkbox" checked={contactDraft.isActive} onChange={(event) => setContactDraft({ ...contactDraft, isActive: event.target.checked })} />
                                        <span>{copy.active}</span>
                                    </label>
                                )}
                            </div>
                            {modalError && <div className="error-banner admin-error" role="alert">{modalError}</div>}
                            <div className="report-actions">
                                <button type="button" className="text-button" onClick={() => setContactModalOpen(false)}>{copy.cancel}</button>
                                <button type="submit" className="primary-btn" disabled={saving}>{saving ? copy.loading : copy.save}</button>
                            </div>
                        </form>
                    </section>
                </div>
            )}
        </main>
    );
}
