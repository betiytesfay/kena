"use client";

import { FormEvent, useRef, useState } from "react";
import { LangCode } from "@/data/appData";

interface RecommendedService {
    id: string;
    name: string;
    serviceType: string;
    city: string;
    region: string;
    phone: string | null;
    hours: string | null;
    is247: boolean;
}

interface ChatMessage {
    id: string;
    sender: "bot" | "user";
    text: string;
    services?: RecommendedService[];
}

const chatLabels: Record<
    LangCode,
    {
        btn: string;
        title: string;
        subtitle: string;
        greeting: string;
        placeholder: string;
        send: string;
        chips: string[];
        typing: string;
    }
> = {
    am: {
        btn: "የድጋፍ ውይይት",
        title: "የቀና ረዳት",
        subtitle: "ሚስጥራዊ እና ነፃ መመሪያ",
        greeting: "ሰላም! እዚህ ደህና ነዎት። ምን ዓይነት እርዳታ እንደሚፈልጉ (የሕግ ድጋፍ፣ ሕክምና፣ መጠለያ) እና ከተማዎን ይንገሩኝ።",
        placeholder: "መልዕክትዎን እዚህ ይጻፉ...",
        send: "ላክ",
        chips: ["የሕግ ድጋፍ እፈልጋለሁ", "የሕክምና ማዕከል አዳማ", "መጠለያ አዲስ አበባ", "ድንገተኛ አደጋ"],
        typing: "በመፈለግ ላይ...",
    },
    om: {
        btn: "Gargaarsa Haasa'aa",
        title: "Gargaaraa Kena",
        subtitle: "Qajeelfama iccitii fi bilisaa",
        greeting: "Nagaa! Asitti nagaa qabdu. Gargaarsa akkamii (seera, fayyaa, iddoo eegumsaa) fi magaalaa keessan natti himaa.",
        placeholder: "Ergaa keessan barreessaa...",
        send: "Ergi",
        chips: ["Gargaarsa seeraa", "Fayyaa Adaamaa", "Iddoo eegumsaa Finfinnee", "Balaa hatattamaa"],
        typing: "Barbaadaa jira...",
    },
    ti: {
        btn: "ናይ ደገፍ ዕላል",
        title: "ሓጋዚ ቀና",
        subtitle: "ሚስጢራውን ነጻን መምርሒ",
        greeting: "ሰላም! ኣብዚ ብደሓን ኣለኹም። እንታይ ዓይነት ሓገዝ ከም እትደልዩ (ሕጊ፣ ሕክምና፣ መዕቆቢ) ከምኡውን ከተማኹም ንገሩኒ።",
        placeholder: "መልእኽትኹም ኣብዚ ጽሓፉ...",
        send: "ስደድ",
        chips: ["ሕጋዊ ሓገዝ", "ሕክምና ኣዳማ", "መዕቆቢ ኣዲስ ኣበባ", "ህጹጽ ሓደጋ"],
        typing: "ይድለ ኣሎ...",
    },
    so: {
        btn: "Wada-hadalka Caawinta",
        title: "Kaaliyaha Kena",
        subtitle: "Hagitaan qarsoodi ah oo bilaash ah",
        greeting: "Nabad! Halkan waad ku ammaan tahay. Ii sheeg nooca caawimaadda aad rabto (sharci, caafimaad, hoy) iyo magaaladaada.",
        placeholder: "Farriintaada halkan ku qor...",
        send: "Dir",
        chips: ["Kaalmo sharci", "Caafimaad Adama", "Hoy Addis Ababa", "Xaalad degdeg ah"],
        typing: "Waa la raadinayaa...",
    },
};

export default function ChatWidget({ lang }: { lang: LangCode }) {
    const t = chatLabels[lang];
    const [open, setOpen] = useState(false);
    const [input, setInput] = useState("");
    const [loading, setLoading] = useState(false);
    const [messages, setMessages] = useState<ChatMessage[]>([
        { id: "welcome", sender: "bot", text: t.greeting },
    ]);
    const msgCounterRef = useRef(0);

    const nextMsgId = (prefix: string) => {
        msgCounterRef.current += 1;
        return `${prefix}-${msgCounterRef.current}`;
    };

    const sendMessage = async (textToSend: string) => {
        const trimmed = textToSend.trim();
        if (!trimmed || loading) return;

        const userMsg: ChatMessage = { id: nextMsgId("u"), sender: "user", text: trimmed };
        setMessages((prev) => [...prev, userMsg]);
        setInput("");
        setLoading(true);

        try {
            const res = await fetch("/api/chat", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ message: trimmed, lang }),
            });
            const data = await res.json();
            const botMsg: ChatMessage = {
                id: nextMsgId("b"),
                sender: "bot",
                text: data.reply || t.greeting,
                services: data.services || [],
            };
            setMessages((prev) => [...prev, botMsg]);
        } catch {
            setMessages((prev) => [
                ...prev,
                { id: nextMsgId("b"), sender: "bot", text: t.greeting },
            ]);
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        sendMessage(input);
    };

    return (
        <div className="chat-widget-root">
            {open && (
                <div className="chat-panel" role="dialog" aria-label={t.title}>
                    <div className="chat-header">
                        <div>
                            <strong>{t.title}</strong>
                            <span>{t.subtitle}</span>
                        </div>
                        <button type="button" className="icon-btn" onClick={() => setOpen(false)} aria-label="Close">
                            ✕
                        </button>
                    </div>

                    <div className="chat-messages">
                        {messages.map((m) => (
                            <div key={m.id} className={`chat-bubble ${m.sender}`}>
                                <p>{m.text}</p>
                                {m.services && m.services.length > 0 && (
                                    <div className="chat-services-list">
                                        {m.services.map((sp) => (
                                            <div key={sp.id} className="chat-service-item">
                                                <strong>{sp.name}</strong>
                                                <small>{sp.city}, {sp.region}{sp.hours ? ` · ${sp.hours}` : ""}</small>
                                                {sp.phone && (
                                                    <a href={`tel:${sp.phone}`} className="chat-call-link">
                                                        {sp.phone}
                                                    </a>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        ))}
                        {loading && <div className="chat-bubble bot"><p>{t.typing}</p></div>}
                    </div>

                    <div className="chat-chips">
                        {t.chips.map((chip) => (
                            <button key={chip} type="button" className="pill" onClick={() => sendMessage(chip)}>
                                {chip}
                            </button>
                        ))}
                    </div>

                    <form className="chat-input-row" onSubmit={handleSubmit}>
                        <input
                            type="text"
                            className="form-control"
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            placeholder={t.placeholder}
                        />
                        <button type="submit" className="primary-btn" disabled={loading || !input.trim()}>
                            {t.send}
                        </button>
                    </form>
                </div>
            )}

            {!open && (
                <button
                    type="button"
                    className="primary-btn chat-fab"
                    onClick={() => setOpen(true)}
                >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
                    </svg>
                    <span>{t.btn}</span>
                </button>
            )}
        </div>
    );
}
