"use client";

import { useCallback, useEffect, useState } from "react";
import DecoyScreen from "@/components/DecoyScreen";
import ReportView from "@/components/ReportView";
import { AdminView, HomeView, PlacesView, StoriesView } from "@/components/AppViews";
import { LangCode, translations, ViewName } from "@/data/appData";

export default function Page() {
  const [isDecoy, setIsDecoy] = useState(true);
  const [activeView, setActiveView] = useState<ViewName>("home");
  const [lang, setLang] = useState<LangCode>("am");
  const [darkTheme, setDarkTheme] = useState(false);

  const t = translations[lang];

  const handleQuickExit = useCallback(() => {
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    setActiveView("home");
    setIsDecoy(true);
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", darkTheme ? "dark" : "light");
  }, [darkTheme]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isDecoy) {
        handleQuickExit();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isDecoy, handleQuickExit]);

  if (isDecoy) {
    return (
      <DecoyScreen
        onEnter={() => {
          setActiveView("home");
          setIsDecoy(false);
        }}
      />
    );
  }

  return (
    <div className="app-shell">
      {/* Top Header */}
      <header className="topbar">
        <div className="brand">
          <div className="brand-circle">O</div>
          <div className="brand-text">
            <h1>{t.brandTitle}</h1>
            <span>{t.brandSubtitle}</span>
          </div>
        </div>

        <div className="topbar-actions">
          <select
            className="lang-select"
            value={lang}
            onChange={(e) => setLang(e.target.value as LangCode)}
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
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
            </svg>
          </button>

          <button type="button" className="exit-btn" onClick={handleQuickExit} title="ፈጣን መውጫ (Esc)">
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
        {/* Desktop Sidebar */}
        <aside className="sidebar">
          <nav className="nav-list">
            <button
              type="button"
              className={`nav-item ${activeView === "home" ? "active" : ""}`}
              onClick={() => setActiveView("home")}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
              </svg>
              <span>{t.navHome}</span>
            </button>

            <button
              type="button"
              className={`nav-item ${activeView === "stories" ? "active" : ""}`}
              onClick={() => setActiveView("stories")}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
                <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
              </svg>
              <span>{t.navStories}</span>
            </button>

            <button
              type="button"
              className={`nav-item ${activeView === "report" ? "active" : ""}`}
              onClick={() => setActiveView("report")}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
                <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
              </svg>
              <span>{t.navReport}</span>
            </button>

            <button
              type="button"
              className={`nav-item ${activeView === "places" ? "active" : ""}`}
              onClick={() => setActiveView("places")}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                <circle cx="12" cy="10" r="3" />
              </svg>
              <span>{t.navPlaces}</span>
            </button>
          </nav>

          <button
            type="button"
            className={`nav-item ${activeView === "admin" ? "active" : ""}`}
            onClick={() => setActiveView("admin")}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
              <circle cx="12" cy="7" r="4" />
            </svg>
            <span>{t.navAdmin}</span>
          </button>
        </aside>

        {/* Active View Content */}
        <main className="main-content">
          {activeView === "home" && <HomeView lang={lang} onNavigate={setActiveView} />}
          {activeView === "stories" && <StoriesView onNavigate={setActiveView} />}
          {activeView === "report" && <ReportView onNavigate={setActiveView} />}
          {activeView === "places" && <PlacesView />}
          {activeView === "admin" && <AdminView />}
        </main>
      </div>

      {/* Mobile Bottom Bar */}
      <nav className="mobile-bottom-nav">
        <button
          type="button"
          className={`mobile-nav-btn ${activeView === "home" ? "active" : ""}`}
          onClick={() => setActiveView("home")}
        >
          <span>{t.navHome}</span>
        </button>
        <button
          type="button"
          className={`mobile-nav-btn ${activeView === "stories" ? "active" : ""}`}
          onClick={() => setActiveView("stories")}
        >
          <span>{t.navStories}</span>
        </button>
        <button
          type="button"
          className={`mobile-nav-btn ${activeView === "report" ? "active" : ""}`}
          onClick={() => setActiveView("report")}
        >
          <span>{t.navReport}</span>
        </button>
        <button
          type="button"
          className={`mobile-nav-btn ${activeView === "places" ? "active" : ""}`}
          onClick={() => setActiveView("places")}
        >
          <span>{t.navPlaces}</span>
        </button>
      </nav>
    </div>
  );
}