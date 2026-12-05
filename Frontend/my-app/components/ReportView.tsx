"use client";

import { useEffect, useRef, useState } from "react";
import { ViewName } from "@/data/appData";

interface ReportViewProps {
    onNavigate: (view: ViewName) => void;
}

export default function ReportView({ onNavigate }: ReportViewProps) {
    const [recordingState, setRecordingState] = useState<"idle" | "recording" | "recorded">("idle");
    const [seconds, setSeconds] = useState(0);
    const [audioUrl, setAudioUrl] = useState<string | null>(null);
    const [caseText, setCaseText] = useState("");
    const [micError, setMicError] = useState<string | null>(null);
    const [submitted, setSubmitted] = useState(false);

    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const chunksRef = useRef<Blob[]>([]);
    const streamRef = useRef<MediaStream | null>(null);

    useEffect(() => {
        if (recordingState !== "recording") return;
        const interval = setInterval(() => {
            setSeconds((prev) => prev + 1);
        }, 1000);
        return () => clearInterval(interval);
    }, [recordingState]);

    useEffect(() => {
        return () => {
            if (audioUrl) URL.revokeObjectURL(audioUrl);
            streamRef.current?.getTracks().forEach((track) => track.stop());
        };
    }, [audioUrl]);

    const formatTime = (totalSec: number) => {
        const mins = Math.floor(totalSec / 60)
            .toString()
            .padStart(2, "0");
        const secs = (totalSec % 60).toString().padStart(2, "0");
        return `${mins}:${secs}`;
    };

    const startRecording = async () => {
        setMicError(null);
        if (!navigator.mediaDevices?.getUserMedia) {
            setMicError("ይህ ብራውዘር ድምጽ መቅዳትን አይደግፍም። እባክዎ ከታች ባለው ሳጥን ውስጥ ይጻፉ።");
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

            recorder.onstop = () => {
                const blob = new Blob(chunksRef.current, { type: "audio/webm" });
                const url = URL.createObjectURL(blob);
                setAudioUrl(url);
                setRecordingState("recorded");
                stream.getTracks().forEach((track) => track.stop());
            };

            mediaRecorderRef.current = recorder;
            recorder.start();
            setSeconds(0);
            setRecordingState("recording");
        } catch {
            setMicError("የማይክሮፎን ፈቃድ አልተሰጠም። እባክዎ ከታች ባለው ሳጥን ውስጥ ይጻፉ።");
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
        setSeconds(0);
        setRecordingState("idle");
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!audioUrl && !caseText.trim()) return;
        setSubmitted(true);
    };

    const handleReset = () => {
        clearRecording();
        setCaseText("");
        setSubmitted(false);
        onNavigate("home");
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
                    <div className="eyebrow">በደህና ደርሷል</div>
                    <h2 className="page-title">ጥያቄዎ ተቀብሏል</h2>
                    <p className="page-subtitle">
                        የላኩት መረጃ በደህና ደርሷል። የተረጋገጠ ባለሙያ በቅርቡ ይመለከተዋል። ማንነትዎ አልተጋራም።
                    </p>

                    <div className="ref-code-box">
                        <small>የጥያቄ መለያ</small>
                        <strong>ሰላም-፺፬፰፬</strong>
                        <span>ይህን መለያ ካስፈለገዎት ይያዙት</span>
                    </div>

                    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "12px" }}>
                        <button type="button" className="primary-btn" onClick={() => onNavigate("places")}>
                            በአቅራቢያዬ ያሉትን አሳይ
                        </button>
                        <button
                            type="button"
                            onClick={handleReset}
                            style={{ textDecoration: "underline", color: "var(--text-secondary)", fontSize: "0.9rem" }}
                        >
                            ወደ መነሻ
                        </button>
                    </div>
                </div>
            </section>
        );
    }

    return (
        <section>
            <div className="eyebrow">በእርስዎ ፍጥነት</div>
            <h2 className="page-title">ጉዳይዎን ያሳውቁ</h2>
            <p className="page-subtitle">ድምጽዎን በመቅዳት ወይም ከታች ባለው ሳጥን ውስጥ በመጻፍ በሚስጥር መላክ ይችላሉ።</p>

            <form className="report-card" onSubmit={handleSubmit}>
                {/* 1. Voice Recorder */}
                <div className={`recorder-box ${recordingState === "recording" ? "recording" : ""}`}>
                    {micError && <div className="error-banner">{micError}</div>}

                    {recordingState === "idle" && (
                        <>
                            <button
                                type="button"
                                className="mic-circle-btn"
                                onClick={startRecording}
                                aria-label="ድምጽ ቅዳ"
                            >
                                <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                    <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
                                    <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                                    <line x1="12" y1="19" x2="12" y2="23" />
                                    <line x1="8" y1="23" x2="16" y2="23" />
                                </svg>
                            </button>
                            <div>
                                <strong style={{ display: "block", fontSize: "1rem" }}>በድምጽ ለማሳወቅ ይጫኑ</strong>
                                <span style={{ fontSize: "0.84rem", color: "var(--text-secondary)" }}>
                                    መናገር ካልፈለጉ ከታች በጽሑፍ መግለጽ ይችላሉ
                                </span>
                            </div>
                        </>
                    )}

                    {recordingState === "recording" && (
                        <>
                            <button
                                type="button"
                                className="mic-circle-btn stop"
                                onClick={stopRecording}
                                aria-label="መቅዳት አቁም"
                            >
                                <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
                                    <rect x="6" y="6" width="12" height="12" rx="2" />
                                </svg>
                            </button>
                            <div className="timer-badge">{formatTime(seconds)}</div>
                            <span style={{ fontSize: "0.88rem", fontWeight: 600 }}>
                                ድምጽ በመቅዳት ላይ... ለማቆም ቀዩን ቁልፍ ይጫኑ
                            </span>
                        </>
                    )}

                    {recordingState === "recorded" && audioUrl && (
                        <>
                            <div style={{ fontWeight: 700, color: "var(--primary)" }}>
                                ድምጽ ተቀድቷል ({formatTime(seconds)})
                            </div>
                            <div className="audio-preview-row">
                                <audio controls src={audioUrl} />
                                <button type="button" className="secondary-btn" onClick={clearRecording}>
                                    አጥፋና እንደገና ቅዳ
                                </button>
                            </div>
                        </>
                    )}
                </div>

                {/* 2. Single Text Box */}
                <label htmlFor="case-textbox" className="report-textarea-label">
                    ጉዳይዎን በጽሑፍ ይግለጹ
                </label>
                <textarea
                    id="case-textbox"
                    className="report-textarea"
                    value={caseText}
                    onChange={(e) => setCaseText(e.target.value)}
                    placeholder="ያጋጠመዎትን ሁኔታ ወይም የሚፈልጉትን እርዳታ እዚህ ይጻፉ..."
                />

                {/* Submit */}
                <div className="report-actions">
                    <button
                        type="button"
                        onClick={() => onNavigate("home")}
                        style={{ textDecoration: "underline", color: "var(--text-secondary)", fontSize: "0.9rem" }}
                    >
                        ወደ መነሻ
                    </button>

                    <button
                        type="submit"
                        className="primary-btn"
                        disabled={!audioUrl && !caseText.trim()}
                    >
                        <span>ጥያቄውን ላክ</span>
                        <span>→</span>
                    </button>
                </div>
            </form>

            <div className="privacy-footer-note">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                </svg>
                <span>ድምጽዎ እና ጽሑፍዎ በዚህ መሣሪያ ላይ አይቀመጡም</span>
            </div>
        </section>
    );
}