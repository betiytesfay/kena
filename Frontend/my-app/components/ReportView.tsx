"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { LangCode, pageText, ViewName } from "@/data/appData";

interface ReportViewProps {
    lang: LangCode;
    onNavigate: (view: ViewName) => void;
}

function encodeWav(buffer: AudioBuffer): Blob {
    const numChannels = 1;
    const sampleRate = buffer.sampleRate;
    const samples = buffer.getChannelData(0);
    const dataLength = samples.length * 2;
    const arrayBuffer = new ArrayBuffer(44 + dataLength);
    const view = new DataView(arrayBuffer);

    const writeStr = (offset: number, str: string) => {
        for (let i = 0; i < str.length; i += 1) {
            view.setUint8(offset + i, str.charCodeAt(i));
        }
    };

    writeStr(0, "RIFF");
    view.setUint32(4, 36 + dataLength, true);
    writeStr(8, "WAVE");
    writeStr(12, "fmt ");
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, numChannels, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * numChannels * 2, true);
    view.setUint16(32, numChannels * 2, true);
    view.setUint16(34, 16, true);
    writeStr(36, "data");
    view.setUint32(40, dataLength, true);

    let offset = 44;
    for (let i = 0; i < samples.length; i += 1) {
        const s = Math.max(-1, Math.min(1, samples[i]));
        view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
        offset += 2;
    }

    return new Blob([arrayBuffer], { type: "audio/wav" });
}

async function disguiseVoiceBlob(rawBlob: Blob): Promise<Blob> {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return rawBlob;

    const ctx = new AudioCtx();
    try {
        const arrayBuf = await rawBlob.arrayBuffer();
        const decoded = await ctx.decodeAudioData(arrayBuf);
        const rate = 0.8;
        const outLength = Math.ceil(decoded.length / rate);
        const offline = new OfflineAudioContext(1, outLength, decoded.sampleRate);

        const source = offline.createBufferSource();
        source.buffer = decoded;
        source.playbackRate.value = rate;

        const filter = offline.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.value = 2800;

        source.connect(filter);
        filter.connect(offline.destination);
        source.start(0);

        const rendered = await offline.startRendering();
        return encodeWav(rendered);
    } catch {
        return rawBlob;
    } finally {
        await ctx.close().catch(() => {});
    }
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

    const [recordingState, setRecordingState] = useState<"idle" | "recording" | "recorded">("idle");
    const [seconds, setSeconds] = useState(0);
    const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
    const [rawAudioBlob, setRawAudioBlob] = useState<Blob | null>(null);
    const [disguiseVoice, setDisguiseVoice] = useState(true);
    const [audioUrl, setAudioUrl] = useState<string | null>(null);
    const [micError, setMicError] = useState("");

    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const chunksRef = useRef<Blob[]>([]);
    const streamRef = useRef<MediaStream | null>(null);

    useEffect(() => {
        if (recordingState !== "recording") return;
        const timer = setInterval(() => setSeconds((prev) => prev + 1), 1000);
        return () => clearInterval(timer);
    }, [recordingState]);

    useEffect(() => {
        return () => {
            if (audioUrl) URL.revokeObjectURL(audioUrl);
            streamRef.current?.getTracks().forEach((t) => t.stop());
        };
    }, [audioUrl]);

    const formatTime = (s: number) =>
        `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

    const startRecording = async () => {
        setMicError("");
        if (!navigator.mediaDevices?.getUserMedia) {
            setMicError(lang === "am" ? "ይህ ብራውዘር ድምጽ መቅዳትን አይደግፍም።" : "Voice recording is not supported.");
            return;
        }
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            streamRef.current = stream;
            const recorder = new MediaRecorder(stream);
            chunksRef.current = [];
            recorder.ondataavailable = (e) => {
                if (e.data.size > 0) chunksRef.current.push(e.data);
            };
            recorder.onstop = async () => {
                const rawBlob = new Blob(chunksRef.current, { type: "audio/webm" });
                setRawAudioBlob(rawBlob);
                const finalBlob = disguiseVoice ? await disguiseVoiceBlob(rawBlob) : rawBlob;
                const url = URL.createObjectURL(finalBlob);
                setAudioBlob(finalBlob);
                setAudioUrl(url);
                setRecordingState("recorded");
                stream.getTracks().forEach((t) => t.stop());
            };
            mediaRecorderRef.current = recorder;
            recorder.start();
            setSeconds(0);
            setRecordingState("recording");
        } catch {
            setMicError(lang === "am" ? "የማይክሮፎን ፈቃድ አልተሰጠም።" : "Microphone permission denied.");
        }
    };

    const stopRecording = () => {
        if (mediaRecorderRef.current && recordingState === "recording") {
            mediaRecorderRef.current.stop();
        }
    };

    const clearRecording = () => {
        if (audioUrl) URL.revokeObjectURL(audioUrl);
        setAudioUrl(null);
        setAudioBlob(null);
        setRawAudioBlob(null);
        setSeconds(0);
        setRecordingState("idle");
    };

    const toggleDisguiseVoice = async (checked: boolean) => {
        setDisguiseVoice(checked);
        if (recordingState === "recorded" && rawAudioBlob) {
            if (audioUrl) URL.revokeObjectURL(audioUrl);
            const nextBlob = checked ? await disguiseVoiceBlob(rawAudioBlob) : rawAudioBlob;
            setAudioBlob(nextBlob);
            setAudioUrl(URL.createObjectURL(nextBlob));
        }
    };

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
        if (!audioBlob && !story.trim()) {
            setError(lang === "am" ? "እባክዎ ታሪክዎን ይጻፉ ወይም በድምጽ ይቅዱ።" : c.reportError);
            return;
        }

        setSubmitting(true);
        try {
            const formData = new FormData();
            formData.append("city", city.trim());
            formData.append("story", story.trim());
            formData.append("timeAmount", String(Number(timeAmount)));
            formData.append("timeUnit", timeUnit);
            if (phone.trim()) formData.append("phone", phone.trim());
            formData.append("reviewConsent", String(reviewConsent));
            formData.append("callbackConsent", String(phone.trim() ? callbackConsent : false));
            formData.append("language", lang);
            if (audioBlob) {
                const filename = audioBlob.type === "audio/wav" ? "voice-report.wav" : "voice-report.webm";
                formData.append("audio", audioBlob, filename);
                formData.append("audioDurationSeconds", String(Math.max(seconds, 1)));
            }

            const response = await fetch("/api/v1/reports", {
                method: "POST",
                body: formData,
            });

            if (!response.ok) {
                const payload = await response.json().catch(() => null) as { code?: string; error?: string } | null;
                if (payload?.code === "invalid_phone") {
                    setError(c.invalidPhone);
                    return;
                }
                if (payload?.code === "callback_consent_required") {
                    setError(c.callbackConsentRequired);
                    return;
                }
                setError(payload?.error || c.reportError);
                return;
            }
            clearRecording();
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
            <p className="page-subtitle" style={{ marginBottom: "8px" }}>{c.reportSubtitle}</p>
            <p style={{ marginBottom: "22px", fontSize: "0.95rem", color: "var(--text-secondary)" }}>
                {lang === "am"
                    ? "ከእኛ ጋር መነጋገር ይፈልጋሉ? ይደውሉ "
                    : lang === "om"
                    ? "Nu waliin dubbachuu barbaadduu? Bilbilaa "
                    : lang === "ti"
                    ? "ምሳና ክትዘራረቡ ትደልዩ ዶ? ደውሉ "
                    : "Ma rabtaa inaad nala hadasho? Wac "}
                <a
                    href="tel:0900112233"
                    style={{ color: "var(--primary)", fontWeight: 700, textDecoration: "underline" }}
                >
                    0900112233
                </a>
            </p>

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
                    <div className="story-voice-row">
                        <textarea
                            id="report-story"
                            className="report-textarea"
                            maxLength={5000}
                            value={story}
                            onChange={(event) => setStory(event.target.value)}
                            placeholder={c.storyPlaceholder}
                            required={!audioBlob}
                        />
                        <div className={`recorder-box recorder-side ${recordingState === "recording" ? "recording" : ""}`}>
                            {micError && <div className="error-banner" style={{ marginBottom: 0 }}>{micError}</div>}
                            {recordingState === "idle" && (
                                <>
                                    <button
                                        type="button"
                                        className="mic-circle-btn"
                                        onClick={startRecording}
                                        aria-label={lang === "am" ? "ድምጽ ቅዳ" : "Record voice"}
                                    >
                                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                            <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
                                            <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                                            <line x1="12" y1="19" x2="12" y2="23" />
                                            <line x1="8" y1="23" x2="16" y2="23" />
                                        </svg>
                                    </button>
                                    <span style={{ fontSize: "0.84rem", fontWeight: 600 }}>
                                        {lang === "am"
                                            ? "በድምጽ ይቅዱ"
                                            : lang === "om"
                                            ? "Sagalee waraabi"
                                            : lang === "ti"
                                            ? "ድምጺ ቅዳሕ"
                                            : "Cod duub"}
                                    </span>
                                </>
                            )}
                            {recordingState === "recording" && (
                                <>
                                    <button
                                        type="button"
                                        className="mic-circle-btn stop"
                                        onClick={stopRecording}
                                        aria-label={lang === "am" ? "አቁም" : "Stop"}
                                    >
                                        <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                                            <rect x="6" y="6" width="12" height="12" rx="2" />
                                        </svg>
                                    </button>
                                    <div className="timer-badge">{formatTime(seconds)}</div>
                                    <span style={{ fontSize: "0.8rem" }}>
                                        {lang === "am" ? "በመቅዳት ላይ..." : "Recording..."}
                                    </span>
                                </>
                            )}
                            {recordingState === "recorded" && audioUrl && (
                                <>
                                    <div className="timer-badge">{formatTime(seconds)}</div>
                                    <audio controls src={audioUrl} style={{ width: "100%", maxWidth: "220px" }} />
                                    <button type="button" className="secondary-btn" onClick={clearRecording}>
                                        {lang === "am" ? "እንደገና ቅዳ" : lang === "om" ? "Irra deebi'i" : lang === "ti" ? "እንደገና ቅዳሕ" : "Dib u duub"}
                                    </button>
                                </>
                            )}
                            <label className="checkbox-row" style={{ fontSize: "0.78rem", marginTop: "6px" }}>
                                <input
                                    type="checkbox"
                                    checked={disguiseVoice}
                                    onChange={(e) => toggleDisguiseVoice(e.target.checked)}
                                />
                                <span>
                                    {lang === "am"
                                        ? "ድምጽ ቀይር (እንዳይታወቅ)"
                                        : lang === "om"
                                        ? "Sagalee jijjiiri"
                                        : lang === "ti"
                                        ? "ድምጺ ቀይር"
                                        : "Beddel codka"}
                                </span>
                            </label>
                        </div>
                    </div>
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
