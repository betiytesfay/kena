"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import DecoyScreen from "@/components/DecoyScreen";
import ReportView from "@/components/ReportView";
import ChatWidget from "@/components/ChatWidget";
import { HomeView, PlacesView, StoriesView } from "@/components/AppViews";
import { LangCode, translations, ViewName } from "@/data/appData";

const navigation: { view: ViewName; label: keyof (typeof translations)["am"]; icon: "report" | "home" | "stories" | "places" }[] = [
  { view: "report", label: "navReport", icon: "report" },
  { view: "home", label: "navHome", icon: "home" },
  { view: "stories", label: "navStories", icon: "stories" },
  { view: "places", label: "navPlaces", icon: "places" },
];

function NavigationIcon({ icon }: { icon: (typeof navigation)[number]["icon"] }) {
  if (icon === "report") {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
        <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
      </svg>
    );
  }
  if (icon === "home") {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
      </svg>
    );
  }
  if (icon === "stories") {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
        <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
      </svg>
    );
  }
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
      <circle cx="12" cy="10" r="3" />
    </svg>
  );
}

export default function Page() {
  const [isDecoy, setIsDecoy] = useState(true);
  const [activeView, setActiveView] = useState<ViewName>("report");
  const [lang, setLang] = useState<LangCode>("am");
  const [darkTheme, setDarkTheme] = useState(false);
  const [fundModalOpen, setFundModalOpen] = useState(false);
  const [fundAmount, setFundAmount] = useState("500");
  const [fundEmail, setFundEmail] = useState("");
  const [fundLoading, setFundLoading] = useState(false);
  const [fundError, setFundError] = useState("");
  const [fundSubmitted, setFundSubmitted] = useState(false);

  const t = translations[lang];

  const staffLabel: Record<LangCode, string> = {
    am: "የባለሙያ መግቢያ",
    om: "Seensa Hojjettootaa",
    ti: "መእተዊ ሰራሕተኛታት",
    so: "Gelitaanka Shaqaalaha",
  };

  const fundText: Record<
    LangCode,
    { btn: string; title: string; desc: string; amount: string; submit: (a: string) => string; thanks: (a: string) => string; close: string; etb: string }
  > = {
    am: {
      btn: "ይደግፉን",
      title: "ቀናን ይደግፉ",
      desc: "እያንዳንዱ ድጋፍ 24/7 የስልክ መስመሮችን፣ ደህንነቱ የተጠበቀ መጠለያን እና ነፃ የሕግ አገልግሎትን ለማስቀጠል ይረዳል።",
      amount: "መጠን (ብር)",
      submit: (a) => `በ${a} ብር ይደግፉ`,
      thanks: (a) => `ለ${a} ብር ድጋፍዎ እናመሰግናለን! ድጋፍዎ ለሴቶች መጠለያ እና የሕግ እርዳታ ይውላል።`,
      close: "ዝጋ",
      etb: "ብር",
    },
    om: {
      btn: "Nu Deeggaraa",
      title: "Kena Deeggaraa",
      desc: "Deeggarsi hundi sarara bilbilaa 24/7, iddoo eegumsaa fi gargaarsa seeraa bilisaa itti fufsiisuuf gargaara.",
      amount: "Hanga (Birrii)",
      submit: (a) => `Birrii ${a}tiin deeggaraa`,
      thanks: (a) => `Deeggarsa Birrii ${a} keessaniif galatoomaa!`,
      close: "Cufi",
      etb: "Birrii",
    },
    ti: {
      btn: "ደግፉና",
      title: "ንቀና ደግፉ",
      desc: "ነፍሲ ወከፍ ደገፍ 24/7 መስመር ስልኪ፣ ውሑስ መዕቆቢን ነጻ ሕጋዊ ሓገዝን ንምቕጻል ይሕግዝ።",
      amount: "መጠን (ብር)",
      submit: (a) => `ብ${a} ብር ደግፉ`,
      thanks: (a) => `ንናይ ${a} ብር ደገፍኩም ነመስግን!`,
      close: "ዕጸው",
      etb: "ብር",
    },
    so: {
      btn: "Na Taageer",
      title: "Taageer Kena",
      desc: "Tabaruc kasta wuxuu caawiyaa sii wadista khadka 24/7, hoyga nabdoon, iyo kaalmada sharciga ee bilaashka ah.",
      amount: "Qaddarka (Birr)",
      submit: (a) => `Ku taageer ${a} Birr`,
      thanks: (a) => `Waad ku mahadsan tahay taageeradaada ${a} Birr!`,
      close: "Xir",
      etb: "Birr",
    },
  };
  const ft = fundText[lang];

  const handleLanguageChange = (nextLang: LangCode) => {
    setLang(nextLang);
    window.localStorage.setItem("kena-language", nextLang);
  };

  const handleQuickExit = useCallback(() => {
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    setActiveView("report");
    setIsDecoy(true);
  }, []);

  useEffect(() => {
    const savedLang = window.localStorage.getItem("kena-language");
    if (savedLang && ["am", "om", "ti", "so"].includes(savedLang)) {
      setLang(savedLang as LangCode);
    }

    const params = new URLSearchParams(window.location.search);
    const txRef = params.get("tx_ref");
    if (txRef) {
      fetch(`/api/donations/verify/${encodeURIComponent(txRef)}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data?.verified) {
            setFundAmount(String(data.donation?.amount_etb || "500"));
            setFundSubmitted(true);
            setIsDecoy(false);
            setFundModalOpen(true);
          }
        })
        .catch(() => {})
        .finally(() => {
          window.history.replaceState({}, "", window.location.pathname);
        });
    }
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", darkTheme ? "dark" : "light");
  }, [darkTheme]);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isDecoy) handleQuickExit();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isDecoy, handleQuickExit]);

  if (isDecoy) {
    return (
      <DecoyScreen
        lang={lang}
        onLanguageChange={handleLanguageChange}
        onEnter={() => {
          setActiveView("report");
          setIsDecoy(false);
        }}
      />
    );
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-circle">K</div>
          <div className="brand-text">
            <h1>{t.brandTitle}</h1>
            <span>{t.brandSubtitle}</span>
          </div>
        </div>

        <div className="topbar-actions">
          <button
            type="button"
            className="primary-btn fund-us-btn"
            onClick={() => {
              setFundSubmitted(false);
              setFundModalOpen(true);
            }}
          >
            {ft.btn}
          </button>

          <select
            className="lang-select"
            value={lang}
            onChange={(e) => handleLanguageChange(e.target.value as LangCode)}
            aria-label="Language"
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
            title="Dark / Light Theme"
            aria-label="Dark / Light Theme"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
            </svg>
          </button>

          <button type="button" className="exit-btn" onClick={handleQuickExit} title={t.exit}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            <span className="exit-label">{t.exit}</span>
          </button>
        </div>
      </header>

      <div className="workspace">
        <aside className="sidebar">
          <nav className="nav-list" aria-label="Main navigation">
            {navigation.map(({ view, label, icon }) => (
              <button
                key={view}
                type="button"
                className={`nav-item ${activeView === view ? "active" : ""} ${view === "stories" ? "nav-history" : ""}`}
                onClick={() => setActiveView(view)}
              >
                <NavigationIcon icon={icon} />
                <span>{t[label]}</span>
              </button>
            ))}
          </nav>
          <Link
            href="/support"
            className="nav-item"
            style={{ borderTop: "1px solid var(--border)", paddingTop: "14px", textDecoration: "none", borderRadius: 0 }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
            <span>{staffLabel[lang]}</span>
          </Link>
        </aside>

        <main className="main-content">
          {activeView === "home" && <HomeView lang={lang} onNavigate={setActiveView} />}
          {activeView === "stories" && <StoriesView lang={lang} onNavigate={setActiveView} />}
          {activeView === "report" && <ReportView lang={lang} onNavigate={setActiveView} />}
          {activeView === "places" && <PlacesView lang={lang} />}
        </main>
      </div>

      <nav className="mobile-bottom-nav" aria-label="Main navigation">
        {navigation.map(({ view, label }) => (
          <button
            key={view}
            type="button"
            className={`mobile-nav-btn ${activeView === view ? "active" : ""} ${view === "report" ? "mobile-report-tab" : ""} ${view === "stories" ? "mobile-history-tab" : ""}`}
            onClick={() => setActiveView(view)}
          >
            <span>{t[label]}</span>
          </button>
        ))}
      </nav>

      {fundModalOpen && (
        <div className="modal-backdrop" onClick={() => setFundModalOpen(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-top">
              <h3 style={{ fontSize: "1.15rem" }}>{ft.title}</h3>
              <button type="button" className="icon-btn" onClick={() => setFundModalOpen(false)}>
                ✕
              </button>
            </div>
            {fundSubmitted ? (
              <div style={{ textAlign: "center", padding: "12px 0" }}>
                <p style={{ marginBottom: "14px", fontWeight: 600 }}>{ft.thanks(fundAmount)}</p>
                <button type="button" className="primary-btn" onClick={() => setFundModalOpen(false)}>
                  {ft.close}
                </button>
              </div>
            ) : (
              <div>
                <p style={{ fontSize: "0.9rem", color: "var(--text-secondary)", marginBottom: "14px" }}>
                  {ft.desc}
                </p>
                <div className="filter-pills" style={{ marginBottom: "14px" }}>
                  {["100", "500", "1000", "2500"].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      className={`pill ${fundAmount === amt ? "active" : ""}`}
                      onClick={() => setFundAmount(amt)}
                    >
                      {amt} {ft.etb}
                    </button>
                  ))}
                </div>
                <div className="form-group">
                  <label htmlFor="fund-custom-amount">{ft.amount}</label>
                  <input
                    id="fund-custom-amount"
                    className="form-control"
                    type="number"
                    min="10"
                    value={fundAmount}
                    onChange={(e) => setFundAmount(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="fund-email">
                    {lang === "am" ? "ኢሜይል (አማራጭ)" : lang === "om" ? "Imeelii (Filannoo)" : lang === "ti" ? "ኢመይል (ኣማራጺ)" : "Iimayl (Ikhtiyaari)"}
                  </label>
                  <input
                    id="fund-email"
                    className="form-control"
                    type="email"
                    value={fundEmail}
                    onChange={(e) => setFundEmail(e.target.value)}
                    placeholder="supporter@example.com"
                  />
                </div>
                {fundError && <div className="error-banner" role="alert">{fundError}</div>}
                <button
                  type="button"
                  className="primary-btn"
                  style={{ width: "100%" }}
                  disabled={fundLoading}
                  onClick={async () => {
                    setFundError("");
                    setFundLoading(true);
                    try {
                      const res = await fetch("/api/donations", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          amountEtb: Number(fundAmount),
                          email: fundEmail.trim() || undefined,
                        }),
                      });
                      const data = await res.json();
                      if (res.ok && data?.checkoutUrl) {
                        window.location.href = data.checkoutUrl;
                        return;
                      }
                      setFundError(
                        typeof data?.error === "string"
                          ? data.error
                          : lang === "am"
                          ? "ክፍያውን ማስጀመር አልተቻለም።"
                          : "Could not initialize payment.",
                      );
                    } catch {
                      setFundError(lang === "am" ? "ክፍያውን ማስጀመር አልተቻለም።" : "Could not initialize payment.");
                    } finally {
                      setFundLoading(false);
                    }
                  }}
                >
                  {fundLoading ? "..." : ft.submit(fundAmount)}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
      <ChatWidget lang={lang} />
    </div>
  );
}
