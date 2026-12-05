"use client";

import { useCallback, useEffect, useState } from "react";
import DecoyScreen from "@/components/DecoyScreen";
import ReportView from "@/components/ReportView";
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

  const t = translations[lang];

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
                className={`nav-item ${activeView === view ? "active" : ""} ${view === "report" ? "nav-primary" : ""} ${view === "stories" ? "nav-history" : ""}`}
                onClick={() => setActiveView(view)}
              >
                <NavigationIcon icon={icon} />
                <span>{t[label]}</span>
              </button>
            ))}
          </nav>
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
    </div>
  );
}
