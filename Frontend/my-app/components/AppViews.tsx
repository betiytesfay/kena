"use client";

import { useState } from "react";
import {
    initialWorkers,
    placesData,
    storiesData,
    translations,
    LangCode,
    ViewName,
    Worker,
} from "@/data/appData";

export function HomeView({
    lang,
    onNavigate,
}: {
    lang: LangCode;
    onNavigate: (view: ViewName) => void;
}) {
    const [playing, setPlaying] = useState(false);
    const t = translations[lang];

    const handleListen = () => {
        if (!("speechSynthesis" in window)) return;
        if (playing) {
            window.speechSynthesis.cancel();
            setPlaying(false);
        } else {
            const utter = new SpeechSynthesisUtterance(`${t.homeHeading} ${t.homeSubtitle}`);
            utter.onend = () => setPlaying(false);
            setPlaying(true);
            window.speechSynthesis.speak(utter);
        }
    };

    return (
        <section>
            <div className="eyebrow">{t.homeGreeting}</div>
            <h2 className="page-title">{t.homeHeading}</h2>
            <p className="page-subtitle">{t.homeSubtitle}</p>

            <button type="button" className={`audio-btn ${playing ? "playing" : ""}`} onClick={handleListen}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                    <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                </svg>
                <span>{t.listen}</span>
            </button>

            <div className="home-grid">
                <button type="button" className="action-card" onClick={() => onNavigate("stories")}>
                    <div className="card-pattern warm" />
                    <div>
                        <div className="card-icon-badge warm">
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
                                <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
                            </svg>
                        </div>
                        <div className="card-kicker">{t.readKicker}</div>
                        <h3>{t.readTitle}</h3>
                    </div>
                    <div className="card-footer-row">
                        <p className="card-desc">{t.readDesc}</p>
                        <div className="circle-arrow">→</div>
                    </div>
                </button>

                <button type="button" className="action-card" onClick={() => onNavigate("report")}>
                    <div className="card-pattern green" />
                    <div>
                        <div className="card-icon-badge green">
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
                                <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                            </svg>
                        </div>
                        <div className="card-kicker">{t.startKicker}</div>
                        <h3>{t.startTitle}</h3>
                    </div>
                    <div className="card-footer-row">
                        <p className="card-desc">{t.startDesc}</p>
                        <div className="circle-arrow solid">→</div>
                    </div>
                </button>
            </div>

            <div className="privacy-box">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ color: "var(--primary)", flexShrink: 0, marginTop: "2px" }}>
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                </svg>
                <div>
                    <h4>{t.privacyTitle}</h4>
                    <p>{t.privacyBody}</p>
                </div>
            </div>
        </section>
    );
}

export function StoriesView({ onNavigate }: { onNavigate: (view: ViewName) => void }) {
    const [cat, setCat] = useState<"all" | "help" | "healing" | "new">("all");
    const filtered = cat === "all" ? storiesData : storiesData.filter((s) => s.cat === cat);

    return (
        <section>
            <div className="eyebrow">እርስዎ ብቻ አይደሉም</div>
            <h2 className="page-title">እውነተኛ ታሪኮች</h2>
            <p className="page-subtitle">ስማቸው ሳይገለጽ የተጋሩ፣ በተስፋ የተሞሉ ታሪኮች።</p>

            <div className="filter-pills">
                {[
                    { key: "all", label: "ሁሉም" },
                    { key: "help", label: "እርዳታ ማግኘት" },
                    { key: "healing", label: "መፈወስ" },
                    { key: "new", label: "አዲስ ጅማሮ" },
                ].map((item) => (
                    <button
                        key={item.key}
                        type="button"
                        className={`pill ${cat === item.key ? "active" : ""}`}
                        onClick={() => setCat(item.key as typeof cat)}
                    >
                        {item.label}
                    </button>
                ))}
            </div>

            <div className="stories-grid">
                {filtered.map((s) => (
                    <article key={s.num} className={`story-card ${s.warm ? "warm-top" : ""}`}>
                        <div className="story-watermark">{s.num}</div>
                        <div>
                            <div className="story-author">
                                <div className="story-avatar">ስ</div>
                                <div className="story-author-meta">
                                    <strong>ስም ያልተገለጸ</strong>
                                    <span>{s.location}</span>
                                </div>
                            </div>
                            <h3>{s.title}</h3>
                            <p>{s.body}</p>
                        </div>
                        <button type="button" className="story-link" onClick={() => onNavigate("report")}>
                            ጥቆማ ለማድረግ →
                        </button>
                    </article>
                ))}
            </div>
        </section>
    );
}

export function PlacesView() {
    const [query, setQuery] = useState("");
    const [selectedId, setSelectedId] = useState(1);

    const filtered = placesData.filter(
        (p) =>
            p.name.toLowerCase().includes(query.toLowerCase()) ||
            p.distance.toLowerCase().includes(query.toLowerCase())
    );

    return (
        <section>
            <div className="eyebrow">በአቅራቢያዎ</div>
            <h2 className="page-title">የድጋፍ ቦታዎች</h2>
            <p className="page-subtitle">በአካል ወይም በስልክ ሊያገኟቸው የሚችሉ የተረጋገጡ ቦታዎች።</p>

            <div className="search-input-wrap">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="11" cy="11" r="8" />
                    <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
                <input
                    className="search-input"
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="በስም ወይም በአካባቢ ይፈልጉ"
                />
            </div>

            <div className="places-layout">
                <div className="places-list">
                    {filtered.map((p) => (
                        <div
                            key={p.id}
                            className={`place-card ${p.id === selectedId ? "active" : ""}`}
                            onClick={() => setSelectedId(p.id)}
                        >
                            <div className="place-left">
                                <div className="place-icon">
                                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                        <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                                        <circle cx="12" cy="10" r="3" />
                                    </svg>
                                </div>
                                <div>
                                    <div className="status-dot">{p.status}</div>
                                    <h4>{p.name}</h4>
                                    <div className="place-meta">
                                        {p.service} · {p.distance}
                                    </div>
                                </div>
                            </div>
                            <a
                                href={`tel:${p.phone}`}
                                className="call-btn"
                                title={`ይደውሉ (${p.phone})`}
                                onClick={(e) => e.stopPropagation()}
                            >
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                                </svg>
                            </a>
                        </div>
                    ))}
                </div>

                <div className="map-panel">
                    <div className="map-roads" />
                    {filtered.map((p) => (
                        <button
                            key={p.id}
                            type="button"
                            className={`map-pin ${p.id === selectedId ? "selected" : ""}`}
                            style={{ top: p.top, left: p.left }}
                            title={p.name}
                            onClick={() => setSelectedId(p.id)}
                        >
                            <span>{p.id}</span>
                        </button>
                    ))}
                    <div className="map-city-badge">አዲስ አበባ</div>
                </div>
            </div>
        </section>
    );
}

export function AdminView() {
    const [workers, setWorkers] = useState<Worker[]>(initialWorkers);
    const [search, setSearch] = useState("");
    const [modalOpen, setModalOpen] = useState(false);
    const [name, setName] = useState("");
    const [role, setRole] = useState("ነርስ");
    const [area, setArea] = useState("");

    const filtered = workers.filter(
        (w) =>
            w.name.toLowerCase().includes(search.toLowerCase()) ||
            w.area.toLowerCase().includes(search.toLowerCase()) ||
            w.role.toLowerCase().includes(search.toLowerCase())
    );

    const handleAddWorker = (e: React.FormEvent) => {
        e.preventDefault();
        if (!name.trim() || !area.trim()) return;
        setWorkers((prev) => [
            {
                initials: name.trim().charAt(0),
                name: name.trim(),
                role,
                area: area.trim(),
                status: "ተገኝቷል",
            },
            ...prev,
        ]);
        setName("");
        setArea("");
        setModalOpen(false);
    };

    return (
        <section>
            <div className="admin-header">
                <div>
                    <div className="eyebrow">የአገልግሎት አስተዳደር</div>
                    <h2 className="page-title" style={{ marginBottom: "4px" }}>እንደምን አደሩ</h2>
                    <p className="page-subtitle" style={{ marginBottom: 0 }}>የዛሬው የድጋፍ አገልግሎት አጠቃላይ እንቅስቃሴ።</p>
                </div>
                <button type="button" className="primary-btn" onClick={() => setModalOpen(true)}>
                    + ባለሙያ መዝግብ
                </button>
            </div>

            <div className="stats-grid">
                <div className="stat-card">
                    <div className="stat-icon">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                            <circle cx="9" cy="7" r="4" />
                        </svg>
                    </div>
                    <div>
                        <small>የተመዘገቡ ባለሙያዎች</small>
                        <strong>{workers.length}</strong>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <rect x="3" y="3" width="18" height="18" rx="2" />
                            <line x1="9" y1="3" x2="9" y2="21" />
                        </svg>
                    </div>
                    <div>
                        <small>ንቁ ማዕከላት</small>
                        <strong>6</strong>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <polyline points="20 6 9 17 4 12" />
                        </svg>
                    </div>
                    <div>
                        <small>የተከናወኑ ጥያቄዎች</small>
                        <strong>30</strong>
                    </div>
                </div>
            </div>

            <div className="table-card">
                <div className="table-toolbar">
                    <h3>የአገልግሎት ሰዎች</h3>
                    <input
                        className="form-control"
                        style={{ maxWidth: "220px" }}
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="ፈልግ..."
                    />
                </div>
                <div className="table-wrap">
                    <table>
                        <thead>
                            <tr>
                                <th>ስም</th>
                                <th>የስራ ድርሻ</th>
                                <th>አካባቢ</th>
                                <th>ሁኔታ</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filtered.map((w, idx) => (
                                <tr key={idx}>
                                    <td>
                                        <div className="worker-cell">
                                            <div className="worker-badge">{w.initials}</div>
                                            <span>{w.name}</span>
                                        </div>
                                    </td>
                                    <td>{w.role}</td>
                                    <td>{w.area}</td>
                                    <td>
                                        <span className="status-pill">{w.status}</span>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {modalOpen && (
                <div className="modal-backdrop">
                    <div className="modal-box">
                        <div className="modal-top">
                            <h3 style={{ fontSize: "1.15rem" }}>አዲስ ባለሙያ ይመዝግቡ</h3>
                            <button type="button" className="icon-btn" onClick={() => setModalOpen(false)}>
                                ✕
                            </button>
                        </div>
                        <form onSubmit={handleAddWorker}>
                            <div className="form-group">
                                <label>ሙሉ ስም</label>
                                <input
                                    className="form-control"
                                    type="text"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    placeholder="ሙሉ ስም ያስገቡ"
                                    required
                                />
                            </div>
                            <div className="form-group">
                                <label>የስራ ድርሻ</label>
                                <select className="form-control" value={role} onChange={(e) => setRole(e.target.value)}>
                                    <option value="ነርስ">ነርስ</option>
                                    <option value="የሕግ አማካሪ">የሕግ አማካሪ</option>
                                    <option value="የሥነ-ልቦና አማካሪ">የሥነ-ልቦና አማካሪ</option>
                                    <option value="የማኅበረሰብ አስተባባሪ">የማኅበረሰብ አስተባባሪ</option>
                                </select>
                            </div>
                            <div className="form-group">
                                <label>ተቋም / አካባቢ</label>
                                <input
                                    className="form-control"
                                    type="text"
                                    value={area}
                                    onChange={(e) => setArea(e.target.value)}
                                    placeholder="ለምሳሌ፡ ልደታ"
                                    required
                                />
                            </div>
                            <div className="form-group">
                                <label>ስልክ ቁጥር</label>
                                <input className="form-control" type="tel" placeholder="09XX XXX XXX" required />
                            </div>
                            <button type="submit" className="primary-btn" style={{ width: "100%", marginTop: "8px" }}>
                                መዝግብ ✓
                            </button>
                        </form>
                    </div>
                </div>
            )}
        </section>
    );
}