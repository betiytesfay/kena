"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";
import type { LangCode } from "@/data/appData";

const STORAGE_KEY = "kena-language";
const CHANGE_EVENT = "kena-language-change";

function subscribe(callback: () => void) {
    window.addEventListener("storage", callback);
    window.addEventListener(CHANGE_EVENT, callback);
    return () => {
        window.removeEventListener("storage", callback);
        window.removeEventListener(CHANGE_EVENT, callback);
    };
}

function getSnapshot(): LangCode {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved && ["am", "om", "ti", "so"].includes(saved)) {
        return saved as LangCode;
    }
    return "am";
}

function getServerSnapshot(): LangCode {
    return "am";
}

export function usePreferredLanguage() {
    const lang = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

    useEffect(() => {
        document.documentElement.lang = lang;
    }, [lang]);

    const setLanguage = useCallback((next: LangCode) => {
        window.localStorage.setItem(STORAGE_KEY, next);
        document.cookie = `${STORAGE_KEY}=${next}; path=/; max-age=31536000; samesite=lax`;
        window.dispatchEvent(new Event(CHANGE_EVENT));
    }, []);

    return [lang, setLanguage] as const;
}
