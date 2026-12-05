"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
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

            <div className="home-support-row">
                <button type="button" className="action-card action-card-wide" onClick={() => onNavigate("places")}>
                    <div className="card-wide-content">
                        <div className="card-icon-badge green" style={{ marginBottom: 0 }}>
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                                <circle cx="12" cy="10" r="3" />
                            </svg>
                        </div>
                        <div>
                            <div className="card-kicker">{t.navPlaces}</div>
                            <h3 style={{ marginBottom: "4px" }}>{pageText[lang].placesTitle}</h3>
                            <p className="card-desc">{pageText[lang].placesSubtitle}</p>
                        </div>
                    </div>
                    <div className="circle-arrow">→</div>
                </button>

                <div className="hotline-card">
                    <div className="hotline-meta">
                        <strong>{lang === "am" ? "ነፃ የአስቸኳይ ጊዜ ስልኮች" : lang === "om" ? "Bilbila Hatattamaa Bilisaa" : lang === "ti" ? "ነጻ ህጹጽ ስልኪ" : "Khadka Degdegga Bilaashka ah"}</strong>
                        <span>{lang === "am" ? "24/7 በቀጥታ ይደውሉ" : lang === "om" ? "24/7 kallattiin bilbilaa" : lang === "ti" ? "24/7 ብቐጥታ ደውሉ" : "24/7 si toos ah u wac"}</span>
                    </div>
                    <div className="hotline-actions">
                        <a href="tel:991" className="secondary-btn">
                            991 · {lang === "am" ? "ፖሊስ" : lang === "om" ? "Poolisii" : lang === "ti" ? "ፖሊስ" : "Booliska"}
                        </a>
                        <a href="tel:7711" className="primary-btn">
                            7711 · {lang === "am" ? "ነፃ የሕግ ድጋፍ" : lang === "om" ? "Gargaarsa Seeraa Bilisaa" : lang === "ti" ? "ነጻ ሕጋዊ ሓገዝ" : "Kaalmada Sharciga"}
                        </a>
                    </div>
                </div>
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

            <div style={{ marginTop: "18px", textAlign: "right" }}>
                <Link href="/support" style={{ fontSize: "0.82rem", color: "var(--text-secondary)", textDecoration: "underline" }}>
                    {lang === "am"
                        ? "የባለሙያ መግቢያ →"
                        : lang === "om"
                        ? "Seensa Hojjettootaa →"
                        : lang === "ti"
                        ? "መእተዊ ሰራሕተኛታት →"
                        : "Gelitaanka Shaqaalaha →"}
                </Link>
            </div>
        </section>
    );
}

interface StoryComment {
    id: string;
    author: string;
    text: string;
    time: string;
}

const initialCommentsByStory: Record<string, StoryComment[]> = {
    "01": [
        { id: "c1", author: "ስም ያልተገለጸ", text: "ብርታት ይስጥሽ፣ ብቻሽን አይደለሽም 💚", time: "ከ2 ሰዓት በፊት" },
        { id: "c2", author: "ስም ያልተገለጸ", text: "ታሪክሽ ለብዙ ሴቶች ተስፋ ይሰጣል።", time: "ከ1 ቀን በፊት" },
    ],
    "02": [
        { id: "c3", author: "ስም ያልተገለጸ", text: "እርዳታ መጠየቅ በእውነት ጥንካሬ ነው።", time: "ከ5 ሰዓት በፊት" },
    ],
    "03": [
        { id: "c4", author: "ስም ያልተገለጸ", text: "አዲስ ጅማሮሽ የተባረከ ይሁን!", time: "ከ1 ቀን በፊት" },
    ],
};

const violenceTypeLabels: Record<
    LangCode,
    Record<"physical" | "sexual" | "psychological" | "economic" | "online" | "other", string>
> = {
    am: {
        physical: "አካላዊ ጥቃት",
        sexual: "ፆታዊ ጥቃት",
        psychological: "የስነ-ልቦና / አእምሯዊ ጥቃት",
        economic: "ኢኮኖሚያዊ ጥቃት",
        online: "የበይነመረብ ጥቃት",
        other: "ሌላ",
    },
    om: {
        physical: "Miidhaa qaamaa",
        sexual: "Miidhaa saalaa",
        psychological: "Miidhaa sammuu / xiinsammuu",
        economic: "Miidhaa dinagdee",
        online: "Miidhaa interneetii",
        other: "Kan biraa",
    },
    ti: {
        physical: "ኣካላዊ መጥቃዕቲ",
        sexual: "ጾታዊ መጥቃዕቲ",
        psychological: "ስነ-ኣእምሮኣዊ መጥቃዕቲ",
        economic: "ቁጠባዊ መጥቃዕቲ",
        online: "ናይ ኢንተርነት መጥቃዕቲ",
        other: "ካልእ",
    },
    so: {
        physical: "Xadgudub jireed",
        sexual: "Xadgudub galmo",
        psychological: "Xadgudub maskaxeed",
        economic: "Xadgudub dhaqaale",
        online: "Xadgudub internetka",
        other: "Kale",
    },
};

const BLOCKED_COMMENT_TERMS = [
    "fuck", "shit", "bitch", "asshole", "bastard", "slut", "whore",
    "idiot", "stupid", "dumb", "liar", "fake", "shut up", "kill yourself",
    "die", "worthless", "ugly", "shame on you", "you deserved it",
    "ውሸታም", "ደደብ", "ባለጌ", "ዝም በይ", "ዝም በል", "አትዋሺ", "ብልግና", "ሞኝ",
];

function hasBlockedCommentWord(text: string): boolean {
    const lower = text.toLowerCase();
    return BLOCKED_COMMENT_TERMS.some((term) => {
        if (/^[a-z\s]+$/.test(term)) {
            const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
            return new RegExp(`\\b${escaped}\\b`, "i").test(lower);
        }
        return lower.includes(term);
    });
}

export function StoriesView({ lang }: { lang: LangCode; onNavigate?: (view: ViewName) => void }) {
    const [cat, setCat] = useState<"all" | "physical" | "sexual" | "psychological" | "economic" | "online" | "other">("all");
    const [stories, setStories] = useState(
        storiesData.map((s, i) => ({
            ...s,
            violenceType: (i === 0 ? "physical" : i === 1 ? "psychological" : "economic") as
                | "physical"
                | "sexual"
                | "psychological"
                | "economic"
                | "online"
                | "other",
        })),
    );
    const [composerOpen, setComposerOpen] = useState(false);
    const [newTitle, setNewTitle] = useState("");
    const [newLocation, setNewLocation] = useState("");
    const [newCat, setNewCat] = useState<"physical" | "sexual" | "psychological" | "economic" | "online" | "other">("physical");
    const [customCat, setCustomCat] = useState("");
    const [newBody, setNewBody] = useState("");
    const [wantsPhone, setWantsPhone] = useState(false);
    const [storyPhone, setStoryPhone] = useState("");
    const [likes, setLikes] = useState<Record<string, { count: number; liked: boolean }>>({
        "01": { count: 24, liked: false },
        "02": { count: 18, liked: false },
        "03": { count: 31, liked: false },
    });
    const [commentsMap, setCommentsMap] = useState<Record<string, StoryComment[]>>(initialCommentsByStory);
    const [openComments, setOpenComments] = useState<Record<string, boolean>>({ "01": true });
    const [drafts, setDrafts] = useState<Record<string, string>>({});
    const [commentErrors, setCommentErrors] = useState<Record<string, string>>({});

    const filtered = cat === "all" ? stories : stories.filter((s) => s.violenceType === cat);
    const c = pageText[lang];
    const isUuid = (v: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(v);

    useEffect(() => {
        let active = true;
        fetch("/api/stories/public")
            .then((r) => (r.ok ? r.json() : null))
            .then((data) => {
                if (!active || !data?.stories?.length) return;
                const dbPosts = data.stories.map((row: {
                    id: string;
                    title: string | null;
                    description: string | null;
                    violence_type: "physical" | "sexual" | "psychological" | "economic" | "online" | "other" | null;
                    custom_category: string | null;
                    location: string | null;
                    likes_count: number;
                    comments: { id: string; author: string; text: string; created_at: string }[];
                }) => ({
                    num: row.id,
                    cat: "help" as const,
                    violenceType: row.violence_type || ("other" as const),
                    tagLabel: row.custom_category || undefined,
                    location: row.location || (lang === "am" ? "ኢትዮጵያ" : "Ethiopia"),
                    title: row.title || (lang === "am" ? "የተጋራ ታሪክ" : "Shared Story"),
                    body: row.description || "",
                    warm: row.violence_type === "psychological",
                }));
                setStories((prev) => [...dbPosts, ...prev.filter((p) => !isUuid(p.num))]);
                setLikes((prev) => {
                    const next = { ...prev };
                    for (const row of data.stories) {
                        next[row.id] = { count: row.likes_count || 0, liked: false };
                    }
                    return next;
                });
                setCommentsMap((prev) => {
                    const next = { ...prev };
                    for (const row of data.stories) {
                        next[row.id] = (row.comments || []).map((cm: { id: string; author: string; text: string; created_at: string }) => ({
                            id: cm.id,
                            author: cm.author,
                            text: cm.text,
                            time: new Date(cm.created_at).toLocaleDateString(),
                        }));
                    }
                    return next;
                });
            })
            .catch(() => {});
        return () => {
            active = false;
        };
    }, [lang]);

    const handleShareStory = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newTitle.trim() || !newBody.trim()) return;

        const trimmedPhone = wantsPhone && storyPhone.trim() ? storyPhone.trim() : null;
        const loc = newLocation.trim() || (lang === "am" ? "ኢትዮጵያ" : "Ethiopia");
        const titleVal = newTitle.trim();
        const bodyVal = newBody.trim();
        const customVal = newCat === "other" && customCat.trim() ? customCat.trim() : null;

        let postId = String(stories.length + 1).padStart(2, "0");
        try {
            const res = await fetch("/api/v1/stories", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    title: titleVal,
                    description: bodyVal,
                    violenceType: newCat,
                    customCategory: customVal,
                    location: loc,
                    phone: trimmedPhone,
                    preferredContactMethod: trimmedPhone ? "phone" : "none",
                    safeToContact: Boolean(trimmedPhone),
                    consentGiven: Boolean(trimmedPhone),
                    preferredLanguage: lang,
                    isPublicStory: true,
                }),
            });
            if (res.ok) {
                const data = await res.json();
                if (data?.story?.id) postId = data.story.id;
            }
        } catch {
            // Keep UI responsive
        }

        const createdPost = {
            num: postId,
            cat: (newCat === "psychological" ? "healing" : newCat === "economic" || newCat === "online" ? "new" : "help") as "help" | "healing" | "new",
            violenceType: newCat,
            tagLabel: customVal || violenceTypeLabels[lang][newCat],
            location: loc,
            title: titleVal,
            body: bodyVal,
            warm: newCat === "psychological",
        };

        setStories((prev) => [createdPost, ...prev]);
        setLikes((prev) => ({ ...prev, [postId]: { count: 0, liked: false } }));
        setNewTitle("");
        setNewLocation("");
        setCustomCat("");
        setNewBody("");
        setWantsPhone(false);
        setStoryPhone("");
        setComposerOpen(false);
    };

    const toggleLike = (num: string) => {
        setLikes((prev) => {
            const curr = prev[num] || { count: 0, liked: false };
            return {
                ...prev,
                [num]: {
                    count: curr.liked ? curr.count - 1 : curr.count + 1,
                    liked: !curr.liked,
                },
            };
        });
        if (isUuid(num)) {
            fetch(`/api/stories/${num}/like`, { method: "POST" }).catch(() => {});
        }
    };

    const toggleComments = (num: string) => {
        setOpenComments((prev) => ({ ...prev, [num]: !prev[num] }));
    };

    const handleAddComment = async (num: string) => {
        const text = (drafts[num] || "").trim();
        if (!text) return;

        const badMsg =
            lang === "am"
                ? "ይህ አስተያየት ተገቢ ያልሆነ ቃል ስላለው ትክክል አይደለም። እባክዎ የድጋፍ ቃላትን ብቻ ይጠቀሙ።"
                : lang === "om"
                ? "Yaadni kun jecha hin malle qaba, sirrii miti. Jechoota deeggarsaa qofa fayyadamaa."
                : lang === "ti"
                ? "እዚ ርኢቶ ዘይግባእ ቃል ስለዘለዎ ቅኑዕ ኣይኮነን። በጃኹም ናይ ደገፍ ቃላት ጥራይ ተጠቐሙ።"
                : "Faalladani waxay leedahay eray aan habboonayn, sax ma aha. Fadlan isticmaal erayo taageero ah oo keliya.";

        if (hasBlockedCommentWord(text)) {
            setCommentErrors((prev) => ({ ...prev, [num]: badMsg }));
            return;
        }

        let commentId = `${Date.now()}`;
        if (isUuid(num)) {
            try {
                const res = await fetch(`/api/stories/${num}/comments`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ text, author: c.anonymous }),
                });
                if (!res.ok) {
                    setCommentErrors((prev) => ({ ...prev, [num]: badMsg }));
                    return;
                }
                const data = await res.json();
                if (data?.comment?.id) commentId = data.comment.id;
            } catch {
                // Keep UI responsive
            }
        }

        setCommentErrors((prev) => ({ ...prev, [num]: "" }));
        setCommentsMap((prev) => ({
            ...prev,
            [num]: [
                ...(prev[num] || []),
                {
                    id: commentId,
                    author: c.anonymous,
                    text,
                    time: lang === "am" ? "አሁን" : lang === "om" ? "Amma" : lang === "ti" ? "ሕጂ" : "Hadda",
                },
            ],
        }));
        setDrafts((prev) => ({ ...prev, [num]: "" }));
        setOpenComments((prev) => ({ ...prev, [num]: true }));
    };

    return (
        <section>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px", flexWrap: "wrap", marginBottom: "18px" }}>
                <h2 className="page-title" style={{ marginBottom: 0 }}>{c.storyTitle}</h2>
                <button type="button" className="primary-btn" onClick={() => setComposerOpen((prev) => !prev)}>
                    {composerOpen
                        ? lang === "am"
                            ? "ዝጋ"
                            : lang === "om"
                            ? "Cufi"
                            : lang === "ti"
                            ? "ዕጸው"
                            : "Xir"
                        : lang === "am"
                        ? "ታሪክዎን ያጋሩ"
                        : lang === "om"
                        ? "Seenaa Keessan Qoodaa"
                        : lang === "ti"
                        ? "ታሪኽኩም ኣካፍሉ"
                        : "La Wadaag Sheekadaada"}
                </button>
            </div>

            <div className="filter-pills">
                {[
                    { key: "all", label: c.filterAll },
                    { key: "physical", label: violenceTypeLabels[lang].physical },
                    { key: "sexual", label: violenceTypeLabels[lang].sexual },
                    { key: "psychological", label: violenceTypeLabels[lang].psychological },
                    { key: "economic", label: violenceTypeLabels[lang].economic },
                    { key: "online", label: violenceTypeLabels[lang].online },
                    { key: "other", label: violenceTypeLabels[lang].other },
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

            <div className="ig-feed">
                {composerOpen && (
                    <form className="ig-post" style={{ padding: "20px" }} onSubmit={handleShareStory}>
                        <div className="form-group">
                            <label htmlFor="story-cat">
                                {lang === "am" ? "ምድብ" : lang === "om" ? "Gosa" : lang === "ti" ? "ምድብ" : "Qaybta"}
                            </label>
                            <select
                                id="story-cat"
                                className="form-control"
                                value={newCat}
                                onChange={(e) => setNewCat(e.target.value as typeof newCat)}
                            >
                                {(["physical", "sexual", "psychological", "economic", "online", "other"] as const).map((vt) => (
                                    <option key={vt} value={vt}>
                                        {violenceTypeLabels[lang][vt]}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {newCat === "other" && (
                            <div className="form-group">
                                <label htmlFor="story-custom-cat">
                                    {lang === "am" ? "ሌላ ምድብ ይግለጹ" : lang === "om" ? "Gosa biraa barreessaa" : lang === "ti" ? "ካልእ ምድብ ግለጹ" : "Qor qayb kale"}
                                </label>
                                <input
                                    id="story-custom-cat"
                                    className="form-control"
                                    type="text"
                                    value={customCat}
                                    onChange={(e) => setCustomCat(e.target.value)}
                                    placeholder={lang === "am" ? "ምድቡን እዚህ ይጻፉ..." : lang === "om" ? "Asitti barreessaa..." : lang === "ti" ? "ኣብዚ ጽሓፉ..." : "Halkan ku qor..."}
                                    required
                                />
                            </div>
                        )}

                        <div className="form-group">
                            <label htmlFor="story-title">
                                {lang === "am" ? "የታሪኩ ርዕስ" : lang === "om" ? "Mata Duree" : lang === "ti" ? "ኣርእስቲ" : "Cinwaanka"}
                            </label>
                            <input
                                id="story-title"
                                className="form-control"
                                type="text"
                                value={newTitle}
                                onChange={(e) => setNewTitle(e.target.value)}
                                placeholder={
                                    lang === "am"
                                        ? "ለምሳሌ፡ አዲስ ጅማሮ"
                                        : lang === "om"
                                        ? "Fakkeenyaaf: Jalqaba haaraa"
                                        : lang === "ti"
                                        ? "ንኣብነት፡ ሓድሽ ጅማሮ"
                                        : "Tusaale: Bilow cusub"
                                }
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="story-location">
                                {lang === "am" ? "ከተማ / አካባቢ (አማራጭ)" : lang === "om" ? "Magaalaa (Filannoo)" : lang === "ti" ? "ከተማ (ኣማራጺ)" : "Magaalada (Ikhtiyaari)"}
                            </label>
                            <input
                                id="story-location"
                                className="form-control"
                                type="text"
                                value={newLocation}
                                onChange={(e) => setNewLocation(e.target.value)}
                                placeholder={lang === "am" ? "ለምሳሌ፡ አዲስ አበባ" : "Addis Ababa"}
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="story-body">
                                {lang === "am" ? "ታሪክዎ" : lang === "om" ? "Seenaa keessan" : lang === "ti" ? "ታሪኽኩም" : "Sheekadaada"}
                            </label>
                            <textarea
                                id="story-body"
                                className="report-textarea"
                                style={{ minHeight: "100px" }}
                                value={newBody}
                                onChange={(e) => setNewBody(e.target.value)}
                                placeholder={
                                    lang === "am"
                                        ? "ሌሎችን ለማበረታታት ታሪክዎን ስም ሳይጠቅሱ እዚህ ያጋሩ..."
                                        : lang === "om"
                                        ? "Warra biroo jajjabeessuuf seenaa keessan maqaa malee asitti qoodaa..."
                                        : lang === "ti"
                                        ? "ንኻልኦት ንምትብባዕ ታሪኽኩም ብዘይ ስም ኣብዚ ኣካፍሉ..."
                                        : "Halkan ku wadaag sheekadaada si aad kuwa kale u dhiirrigeliso..."
                                }
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label>
                                {lang === "am"
                                    ? "ሰዎች እንዲያገኙዎት ስልክ ቁጥርዎን ማከል ይፈልጋሉ? (አልፈልግም ማለት ይችላሉ)"
                                    : lang === "om"
                                    ? "Namoonni akka isin qunnamaniif lakkoofsa bilbilaa dabaluu barbaadduu? (Lakki jechuu dandeessu)"
                                    : lang === "ti"
                                    ? "ሰባት ክረኽቡኹም ቁጽሪ ስልክኹም ክትውስኹ ትደልዩ ዶ? (ኣይደልን ክትብሉ ትኽእሉ)"
                                    : "Ma rabtaa inaad ku darto lambarkaaga si dadku kuula soo xiriiraan? (Maya waad dhihi kartaa)"}
                            </label>
                            <div className="filter-pills" style={{ marginBottom: wantsPhone ? "10px" : 0 }}>
                                <button
                                    type="button"
                                    className={`pill ${!wantsPhone ? "active" : ""}`}
                                    onClick={() => {
                                        setWantsPhone(false);
                                        setStoryPhone("");
                                    }}
                                >
                                    {lang === "am" ? "አልፈልግም" : lang === "om" ? "Lakki" : lang === "ti" ? "ኣይደልን" : "Maya"}
                                </button>
                                <button
                                    type="button"
                                    className={`pill ${wantsPhone ? "active" : ""}`}
                                    onClick={() => setWantsPhone(true)}
                                >
                                    {lang === "am"
                                        ? "አዎ፣ ስልክ ቁጥር አክል"
                                        : lang === "om"
                                        ? "Eeyyee, lakkoofsa dabali"
                                        : lang === "ti"
                                        ? "እወ፣ ቁጽሪ ስልኪ ወስኽ"
                                        : "Haa, ku dar lambar"}
                                </button>
                            </div>
                            {wantsPhone && (
                                <input
                                    className="form-control"
                                    type="tel"
                                    value={storyPhone}
                                    onChange={(e) => setStoryPhone(e.target.value)}
                                    placeholder="09XX XXX XXX"
                                />
                            )}
                        </div>

                        <button type="submit" className="primary-btn" style={{ width: "100%" }}>
                            {lang === "am" ? "ታሪኩን አጋራ" : lang === "om" ? "Seenaa Qoodi" : lang === "ti" ? "ታሪኽ ኣካፍል" : "La Wadaag Sheekada"}
                        </button>
                    </form>
                )}
                {filtered.map((s) => {
                    const likeState = likes[s.num] || { count: 0, liked: false };
                    const postComments = commentsMap[s.num] || [];
                    const isCommentsOpen = Boolean(openComments[s.num]);

                    return (
                        <article key={s.num} className={`ig-post ${s.warm ? "warm-top" : ""}`}>
                            <div className="ig-post-header">
                                <div className="story-author" style={{ marginBottom: 0 }}>
                                    <div className="story-avatar">{c.anonymous.charAt(0)}</div>
                                    <div className="story-author-meta">
                                        <strong>{c.anonymous}</strong>
                                        <span>{s.location}</span>
                                    </div>
                                </div>
                                <span className="status-pill">
                                    {(s as { tagLabel?: string }).tagLabel || violenceTypeLabels[lang][s.violenceType]}
                                </span>
                            </div>

                            <div className="ig-post-body">
                                <h3>{s.title}</h3>
                                <p>{s.body}</p>
                            </div>

                            <div className="ig-actions">
                                <div className="ig-action-left">
                                    <button
                                        type="button"
                                        className={`ig-icon-btn ${likeState.liked ? "liked" : ""}`}
                                        onClick={() => toggleLike(s.num)}
                                        aria-label="Like story"
                                    >
                                        <svg width="20" height="20" viewBox="0 0 24 24" fill={likeState.liked ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2">
                                            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                                        </svg>
                                        <span>{likeState.count}</span>
                                    </button>

                                    <button
                                        type="button"
                                        className="ig-icon-btn"
                                        onClick={() => toggleComments(s.num)}
                                        aria-label="Toggle comments"
                                    >
                                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                            <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
                                        </svg>
                                        <span>{postComments.length}</span>
                                    </button>
                                </div>

                            </div>

                            {isCommentsOpen && (
                                <div className="ig-comments-section">
                                    <div className="ig-comments-list">
                                        {postComments.map((cm) => (
                                            <div key={cm.id} className="ig-comment-row">
                                                <div>
                                                    <strong>{cm.author}</strong>{" "}
                                                    <span>{cm.text}</span>
                                                </div>
                                                <small>{cm.time}</small>
                                            </div>
                                        ))}
                                    </div>

                                    <form
                                        className="ig-comment-form"
                                        onSubmit={(e) => {
                                            e.preventDefault();
                                            handleAddComment(s.num);
                                        }}
                                    >
                                        <input
                                            type="text"
                                            className="form-control"
                                            value={drafts[s.num] || ""}
                                            onChange={(e) => setDrafts((prev) => ({ ...prev, [s.num]: e.target.value }))}
                                            placeholder={
                                                lang === "am"
                                                    ? "የድጋፍ አስተያየት ይጻፉ..."
                                                    : lang === "om"
                                                    ? "Yaada deeggarsaa barreessaa..."
                                                    : lang === "ti"
                                                    ? "ናይ ደገፍ ርኢቶ ጽሓፉ..."
                                                    : "Qor faallo taageero ah..."
                                            }
                                        />
                                        <button type="submit" className="secondary-btn">
                                            {lang === "am" ? "ላክ" : lang === "om" ? "Ergi" : lang === "ti" ? "ስደድ" : "Dir"}
                                        </button>
                                    </form>
                                    {commentErrors[s.num] && (
                                        <div className="error-banner" role="alert" style={{ marginBottom: 0 }}>
                                            {commentErrors[s.num]}
                                        </div>
                                    )}
                                </div>
                            )}
                        </article>
                    );
                })}
            </div>
        </section>
    );
}

export function PlacesView({ lang }: { lang: LangCode }) {
    const [query, setQuery] = useState("");
    const [selectedId, setSelectedId] = useState(1);
    const [places, setPlaces] = useState(placesData);
    const c = pageText[lang];

    useEffect(() => {
        let active = true;
        fetch("/api/support")
            .then((r) => (r.ok ? r.json() : null))
            .then((data) => {
                if (!active || !data?.services?.length) return;
                const pinPositions = [
                    { top: "24%", left: "32%" },
                    { top: "34%", left: "64%" },
                    { top: "58%", left: "78%" },
                    { top: "70%", left: "50%" },
                ];
                const mapped = data.services.map((sp: {
                    is_24_7: boolean;
                    name_am: string;
                    name_en: string;
                    service_type: string;
                    city: string;
                    region: string;
                    phone: string | null;
                }, idx: number) => ({
                    id: idx + 1,
                    status: sp.is_24_7 ? "ሁልጊዜ" : "ክፍት",
                    name: sp.name_am || sp.name_en,
                    service: sp.service_type,
                    distance: `${sp.city}, ${sp.region}`,
                    phone: sp.phone || "991",
                    top: pinPositions[idx % pinPositions.length].top,
                    left: pinPositions[idx % pinPositions.length].left,
                }));
                setPlaces(mapped);
                setSelectedId(1);
            })
            .catch(() => {});
        return () => {
            active = false;
        };
    }, []);

    const filtered = places.filter((place) => {
        return place.name.toLowerCase().includes(query.toLowerCase()) ||
            place.distance.toLowerCase().includes(query.toLowerCase()) ||
            place.service.toLowerCase().includes(query.toLowerCase());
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
                                    <div className="status-dot">{place.status === "ሁልጊዜ" ? c.placeAlways : c.placeOpen}</div>
                                    <h4>{place.name}</h4>
                                    <div className="place-meta">
                                        {place.service} · {place.distance}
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
