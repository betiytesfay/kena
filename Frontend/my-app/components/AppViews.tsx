"use client";

import { useEffect, useState } from "react";
import {
    LangCode,
    pageText,
    placeNames,
    placesData,
    storiesData,
    storyTranslations,
    translations,
    ViewName,
} from "@/data/appData";

const speechLocales: Record<LangCode, string> = {
    am: "am-ET",
    om: "om-ET",
    ti: "ti-ET",
    so: "so-SO",
};

export function HomeView({
    lang,
    onNavigate,
}: {
    lang: LangCode;
    onNavigate: (view: ViewName) => void;
}) {
    const [playing, setPlaying] = useState(false);
    const t = translations[lang];

    useEffect(() => {
        return () => {
            if ("speechSynthesis" in window) window.speechSynthesis.cancel();
        };
    }, []);

    const handleListen = () => {
        if (!("speechSynthesis" in window)) return;
        if (playing) {
            window.speechSynthesis.cancel();
            setPlaying(false);
        } else {
            const utter = new SpeechSynthesisUtterance(`${t.homeHeading} ${t.homeSubtitle}`);
            utter.lang = speechLocales[lang];
            utter.onend = () => setPlaying(false);
            utter.onerror = () => setPlaying(false);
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

export function StoriesView({ lang, onNavigate }: { lang: LangCode; onNavigate: (view: ViewName) => void }) {
    const [cat, setCat] = useState<"all" | "help" | "healing" | "new">("all");
    const [communityStories, setCommunityStories] = useState<{ id: string; story: string; createdAt: string }[]>([]);
    const [communityStoriesUnavailable, setCommunityStoriesUnavailable] = useState(false);
    const filtered = cat === "all" ? storiesData : storiesData.filter((s) => s.cat === cat);
    const c = pageText[lang];

    useEffect(() => {
        let active = true;
        fetch("/api/stories", { cache: "no-store" })
            .then(async (response) => {
                if (!response.ok) throw new Error("Could not load public stories.");
                return response.json();
            })
            .then((stories: { id: string; story: string; createdAt: string }[]) => {
                if (active) setCommunityStories(stories);
            })
            .catch(() => {
                if (active) setCommunityStoriesUnavailable(true);
            });
        return () => {
            active = false;
        };
    }, []);

    return (
        <section>
            <div className="eyebrow">{c.storyEyebrow}</div>
            <h2 className="page-title">{c.storyTitle}</h2>
            <p className="page-subtitle">{c.storySubtitle}</p>
            <button type="button" className="primary-btn stories-share-button" onClick={() => onNavigate("report")}>
                {c.storyShareButton} →
            </button>

            <div className="filter-pills">
                {[
                    { key: "all", label: c.filterAll },
                    { key: "help", label: c.filterHelp },
                    { key: "healing", label: c.filterHealing },
                    { key: "new", label: c.filterNew },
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
                {filtered.map((s) => {
                    const localized = storyTranslations[lang][storiesData.findIndex((story) => story.num === s.num)];
                    return (
                        <article key={s.num} className={`story-card ${s.warm ? "warm-top" : ""}`}>
                            <div className="story-watermark">{s.num}</div>
                            <div>
                                <div className="story-author">
                                    <div className="story-avatar">{c.anonymous.charAt(0)}</div>
                                    <div className="story-author-meta">
                                        <strong>{c.anonymous}</strong>
                                        <span>{localized.location}</span>
                                    </div>
                                </div>
                                <h3>{localized.title}</h3>
                                <p>{localized.body}</p>
                            </div>
                            <button type="button" className="story-link" onClick={() => onNavigate("report")}>
                                {c.shareAction}
                            </button>
                        </article>
                    );
                })}
                {cat === "all" && communityStories.map((story) => (
                    <article key={story.id} className="story-card community-story-card">
                        <div>
                            <div className="story-author">
                                <div className="story-avatar">{c.anonymous.charAt(0)}</div>
                                <div className="story-author-meta">
                                    <strong>{c.anonymous}</strong>
                                    <span>{c.approvedStoryTag} · {new Date(story.createdAt).toLocaleDateString(lang)}</span>
                                </div>
                            </div>
                            <p>{story.story}</p>
                        </div>
                        <button type="button" className="story-link" onClick={() => onNavigate("report")}>
                            {c.shareAction}
                        </button>
                    </article>
                ))}
            </div>
            {communityStoriesUnavailable && <div className="error-banner stories-error">{c.storyLoadError}</div>}
        </section>
    );
}

export function PlacesView({ lang }: { lang: LangCode }) {
    const [query, setQuery] = useState("");
    const [selectedId, setSelectedId] = useState(1);
    const c = pageText[lang];
    const areas: Record<LangCode, string[]> = {
        am: ["ልደታ", "አራዳ", "ቂርቆስ", "ኮልፌ"],
        om: ["Lidataa", "Aradaa", "Kirkos", "Kolfee"],
        ti: ["ልደታ", "ኣራዳ", "ቂርቆስ", "ኮልፌ"],
        so: ["Lideta", "Arada", "Kirkos", "Kolfe"],
    };
    const services = [c.placeService1, c.placeService2, c.placeService3, c.placeService4];
    const getDistance = (id: number, original: string) => {
        const distance = original.match(/\d+(?:\.\d+)?\s*ኪ\.ሜ/);
        if (!distance) return areas[lang][id - 1];
        const amount = distance[0].replace("ኪ.ሜ", "km");
        const from = lang === "am" ? "ከእርስዎ" : lang === "om" ? "isin irraa" : lang === "ti" ? "ካባኹም" : "adkaaga";
        return `${areas[lang][id - 1]} · ${from} ${amount}`;
    };

    const filtered = placesData.filter((place) => {
        const localizedName = placeNames[lang][place.id];
        const localizedService = services[place.id - 1];
        const distance = getDistance(place.id, place.distance);
        const normalizedQuery = query.trim().toLowerCase();
        if (!normalizedQuery) return true;
        return localizedName.toLowerCase().includes(normalizedQuery) ||
            localizedService.toLowerCase().includes(normalizedQuery) ||
            distance.toLowerCase().includes(normalizedQuery);
    });

    return (
        <section>
            <div className="eyebrow">{c.placesEyebrow}</div>
            <h2 className="page-title">{c.placesTitle}</h2>
            <p className="page-subtitle">{c.placesSubtitle}</p>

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
                    placeholder={c.placeSearch}
                />
            </div>

            <div className="places-layout">
                <div className="places-list">
                    {filtered.map((place) => (
                        <div
                            key={place.id}
                            className={`place-card ${place.id === selectedId ? "active" : ""}`}
                            onClick={() => setSelectedId(place.id)}
                        >
                            <div className="place-left">
                                <div className="place-icon">
                                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                        <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                                        <circle cx="12" cy="10" r="3" />
                                    </svg>
                                </div>
                                <div>
                                    <div className="status-dot">{place.id === 2 ? c.placeAlways : c.placeOpen}</div>
                                    <h4>{placeNames[lang][place.id]}</h4>
                                    <div className="place-meta">
                                        {services[place.id - 1]} · {getDistance(place.id, place.distance)}
                                    </div>
                                </div>
                            </div>
                            <a
                                href={`tel:${place.phone}`}
                                className="call-btn"
                                title={`${c.placeCall} (${place.phone})`}
                                aria-label={`${c.placeCall} (${place.phone})`}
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
                    {filtered.map((place) => (
                        <button
                            key={place.id}
                            type="button"
                            className={`map-pin ${place.id === selectedId ? "selected" : ""}`}
                            style={{ top: place.top, left: place.left }}
                            title={placeNames[lang][place.id]}
                            onClick={() => setSelectedId(place.id)}
                        >
                            <span>{place.id}</span>
                        </button>
                    ))}
                    <div className="map-city-badge">{c.mapCity}</div>
                </div>
            </div>
        </section>
    );
}
