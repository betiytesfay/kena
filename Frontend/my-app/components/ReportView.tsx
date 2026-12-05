"use client";

import { FormEvent, useState } from "react";
import { LangCode, pageText, ViewName } from "@/data/appData";

interface ReportViewProps {
    lang: LangCode;
    onNavigate: (view: ViewName) => void;
}

export default function ReportView({ lang, onNavigate }: ReportViewProps) {
    const c = pageText[lang];
    const [city, setCity] = useState("");
    const [story, setStory] = useState("");
    const [timeAmount, setTimeAmount] = useState("1");
    const [timeUnit, setTimeUnit] = useState<"days" | "months">("days");
    const [phone, setPhone] = useState("");
    const [reviewConsent, setReviewConsent] = useState(false);
    const [callbackConsent, setCallbackConsent] = useState(false);
    const [sharePublicly, setSharePublicly] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");
    const [submitted, setSubmitted] = useState(false);

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setError("");

        if (!reviewConsent) {
            setError(c.consentRequired);
            return;
        }
        if (phone.trim() && !callbackConsent) {
            setError(c.callbackConsentRequired);
            return;
        }

        setSubmitting(true);
        try {
            const response = await fetch("/api/reports", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    city: city.trim(),
                    story: story.trim(),
                    timeAmount: Number(timeAmount),
                    timeUnit,
                    phone: phone.trim() || null,
                    reviewConsent,
                    callbackConsent: phone.trim() ? callbackConsent : false,
                    sharePublicly,
                    language: lang,
                }),
            });

            if (!response.ok) {
                const payload = await response.json().catch(() => null) as { code?: string } | null;
                if (payload?.code === "invalid_phone") {
                    setError(c.invalidPhone);
                    return;
                }
                if (payload?.code === "callback_consent_required") {
                    setError(c.callbackConsentRequired);
                    return;
                }
                throw new Error("Report submission failed");
            }
            setSubmitted(true);
        } catch {
            setError(c.reportError);
        } finally {
            setSubmitting(false);
        }
    };

    if (submitted) {
        return (
            <section>
                <div className="confirm-box">
                    <div className="confirm-check">
                        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                            <polyline points="20 6 9 17 4 12" />
                        </svg>
                    </div>
                    <div className="eyebrow">{c.successEyebrow}</div>
                    <h2 className="page-title">{c.successTitle}</h2>
                    <p className="page-subtitle">
                        {c.successBody}
                        {sharePublicly ? ` ${c.publicStoryPending}` : ""}
                    </p>
                    <button type="button" className="primary-btn" onClick={() => onNavigate("home")}>
                        {c.backHome}
                    </button>
                </div>
            </section>
        );
    }

    return (
        <section>
            <div className="eyebrow">{c.reportEyebrow}</div>
            <h2 className="page-title">{c.reportTitle}</h2>
            <p className="page-subtitle">{c.reportSubtitle}</p>

            <form className="report-card story-report-form" onSubmit={handleSubmit}>
                <div className="form-group">
                    <label htmlFor="report-city">{c.cityLabel}</label>
                    <input
                        id="report-city"
                        className="form-control"
                        type="text"
                        autoComplete="address-level2"
                        maxLength={100}
                        value={city}
                        onChange={(event) => setCity(event.target.value)}
                        placeholder={c.cityPlaceholder}
                        required
                    />
                </div>

                <div className="form-group">
                    <label htmlFor="report-story">{c.storyLabel}</label>
                    <textarea
                        id="report-story"
                        className="report-textarea"
                        maxLength={5000}
                        minLength={10}
                        value={story}
                        onChange={(event) => setStory(event.target.value)}
                        placeholder={c.storyPlaceholder}
                        required
                    />
                </div>

                <fieldset className="time-fieldset">
                    <legend>{c.timeLabel}</legend>
                    <label className="sr-only" htmlFor="report-time-amount">{c.amountLabel}</label>
                    <input
                        id="report-time-amount"
                        className="form-control time-amount"
                        type="number"
                        min="1"
                        max="1200"
                        value={timeAmount}
                        onChange={(event) => setTimeAmount(event.target.value)}
                        required
                    />
                    <label className="sr-only" htmlFor="report-time-unit">{c.timeLabel}</label>
                    <select
                        id="report-time-unit"
                        className="form-control time-unit"
                        value={timeUnit}
                        onChange={(event) => setTimeUnit(event.target.value as "days" | "months")}
                    >
                        <option value="days">{c.days}</option>
                        <option value="months">{c.months}</option>
                    </select>
                </fieldset>

                <div className="form-group">
                    <label htmlFor="report-phone">{c.phoneLabel}</label>
                    <input
                        id="report-phone"
                        className="form-control"
                        type="tel"
                        autoComplete="tel"
                        maxLength={20}
                        value={phone}
                        onChange={(event) => {
                            const nextPhone = event.target.value;
                            setPhone(nextPhone);
                            if (!nextPhone.trim()) setCallbackConsent(false);
                        }}
                        placeholder={c.phonePlaceholder}
                    />
                    <small className="field-help">{c.phoneHelp}</small>
                </div>

                <div className="consent-group">
                    <label className="checkbox-row">
                        <input
                            type="checkbox"
                            checked={reviewConsent}
                            onChange={(event) => setReviewConsent(event.target.checked)}
                            required
                        />
                        <span>{c.reviewConsent}</span>
                    </label>
                    {phone.trim() && (
                        <label className="checkbox-row">
                            <input
                                type="checkbox"
                                checked={callbackConsent}
                                onChange={(event) => setCallbackConsent(event.target.checked)}
                                required
                            />
                            <span>{c.callConsent}</span>
                        </label>
                    )}
                    <label className="checkbox-row">
                        <input
                            type="checkbox"
                            checked={sharePublicly}
                            onChange={(event) => setSharePublicly(event.target.checked)}
                        />
                        <span>{c.publicStoryConsent}</span>
                    </label>
                </div>

                {error && <div className="error-banner" role="alert">{error}</div>}

                <div className="report-actions">
                    <button
                        type="button"
                        className="text-button"
                        onClick={() => onNavigate("home")}
                    >
                        {c.backHome}
                    </button>
                    <button type="submit" className="primary-btn" disabled={submitting}>
                        {submitting ? c.submitting : c.submitReport}
                        <span aria-hidden="true">→</span>
                    </button>
                </div>
            </form>

            <div className="privacy-footer-note">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                </svg>
                <span>{c.privacyNote}</span>
            </div>
        </section>
    );
}
