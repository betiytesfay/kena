"use client";

import { FormEvent, useEffect, useState } from "react";
import { adminText, LangCode, translations } from "@/data/appData";

export default function AdminSignIn() {
    const [lang, setLang] = useState<LangCode>("am");
    const [darkTheme, setDarkTheme] = useState(false);
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const copy = adminText[lang];
    const common = translations[lang];

    useEffect(() => {
        const saved = window.localStorage.getItem("kena-language");
        if (saved && ["am", "om", "ti", "so"].includes(saved)) {
            const next = saved as LangCode;
            setLang(next);
            document.documentElement.lang = next;
        }
    }, []);

    useEffect(() => {
        document.documentElement.setAttribute("data-theme", darkTheme ? "dark" : "light");
    }, [darkTheme]);

    const changeLanguage = (next: LangCode) => {
        setLang(next);
        window.localStorage.setItem("kena-language", next);
        document.documentElement.lang = next;
    };

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setError("");
        setSubmitting(true);
        try {
            const response = await fetch("/api/auth/login", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email, password }),
            });
            if (response.status === 503) {
                setError(copy.loginUnavailable);
                setSubmitting(false);
                return;
            }
            if (!response.ok) {
                setError(copy.loginError);
                setSubmitting(false);
                return;
            }
            window.location.replace("/admin");
        } catch {
            setError(copy.loginUnavailable);
            setSubmitting(false);
        }
    };

    return (
        <main className="staff-page">
            <section className="staff-signin-card">
                <div className="staff-page-toolbar">
                    <a className="staff-brand" href="/">{common.brandTitle}</a>
                    <div className="topbar-actions">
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
                    </div>
                </div>
                <div className="eyebrow">{copy.accountRole}</div>
                <h1 className="page-title">{copy.loginTitle}</h1>
                <p className="page-subtitle">{copy.loginSubtitle}</p>
                <form onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label htmlFor="staff-email">{copy.email}</label>
                        <input
                            id="staff-email"
                            className="form-control"
                            type="email"
                            autoComplete="username"
                            maxLength={254}
                            value={email}
                            onChange={(event) => setEmail(event.target.value)}
                            required
                        />
                    </div>
                    <div className="form-group">
                        <label htmlFor="staff-password">{copy.password}</label>
                        <input
                            id="staff-password"
                            className="form-control"
                            type="password"
                            autoComplete="current-password"
                            maxLength={1024}
                            value={password}
                            onChange={(event) => setPassword(event.target.value)}
                            required
                        />
                    </div>
                    {error && <div className="error-banner" role="alert">{error}</div>}
                    <button className="primary-btn staff-submit" type="submit" disabled={submitting}>
                        {submitting ? copy.loading : copy.signIn}
                    </button>
                </form>
                <a className="staff-back-link" href="/">{common.navHome}</a>
            </section>
        </main>
    );
}
