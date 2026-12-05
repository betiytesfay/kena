"use client";

import Link from "next/link";
import { LangCode, pageText, translations } from "@/data/appData";

interface DecoyScreenProps {
    onEnter: () => void;
    lang: LangCode;
    onLanguageChange: (lang: LangCode) => void;
}

export default function DecoyScreen({ onEnter, lang, onLanguageChange }: DecoyScreenProps) {
    return (
        <section className="decoy-screen">
            <div className="decoy-card">
                <select
                    className="lang-select decoy-language"
                    value={lang}
                    onChange={(e) => onLanguageChange(e.target.value as LangCode)}
                    aria-label={translations[lang].languageLabel}
                >
                    <option value="am">አማርኛ</option>
                    <option value="om">Oromoo</option>
                    <option value="ti">ትግርኛ</option>
                    <option value="so">Soomaali</option>
                </select>
                <h1 className="decoy-header">{pageText[lang].decoyHeader}</h1>
                <button
                    type="button"
                    className="decoy-trigger"
                    onClick={onEnter}
                    aria-label={pageText[lang].decoyTitle}
                >
                    <div className="jebena-wrap">
                        <svg
                            viewBox="0 0 200 230"
                            width="175"
                            height="205"
                            fill="none"
                            xmlns="http://www.w3.org/2000/svg"
                        >
                            {/* Woven straw base */}
                            <ellipse cx="102" cy="204" rx="52" ry="12" fill="#C98A4B" stroke="#3B2A1E" strokeWidth="2.5" />
                            <ellipse cx="102" cy="201" rx="42" ry="8" fill="#DFB26B" stroke="#3B2A1E" strokeWidth="2" />
                            {/* Handle */}
                            <path d="M126 112 C164 112, 166 168, 134 176" stroke="#3B2A1E" strokeWidth="11" strokeLinecap="round" />
                            <path d="M126 112 C164 112, 166 168, 134 176" stroke="#5A4232" strokeWidth="5" strokeLinecap="round" />
                            {/* Spout */}
                            <path d="M74 148 C56 138, 46 118, 42 96 L52 94 C57 112, 66 126, 80 134 Z" fill="#463326" stroke="#2B1E16" strokeWidth="2.5" strokeLinejoin="round" />
                            {/* Clay belly */}
                            <circle cx="102" cy="156" r="46" fill="#463326" stroke="#2B1E16" strokeWidth="3" />
                            <path d="M62 156 L78 144 L94 156 L110 144 L126 156 L142 144" stroke="#D99B59" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                            <path d="M62 166 L78 154 L94 166 L110 154 L126 166 L142 154" stroke="#C98A4B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                            {/* Neck & lid */}
                            <path d="M90 113 L93 52 L111 52 L114 113 Z" fill="#463326" stroke="#2B1E16" strokeWidth="3" strokeLinejoin="round" />
                            <ellipse cx="102" cy="51" rx="14" ry="5" fill="#5E4636" stroke="#2B1E16" strokeWidth="2.5" />
                            <path d="M93 48 C93 36, 111 36, 111 48" fill="#8C5835" stroke="#2B1E16" strokeWidth="2.5" />
                            <circle cx="102" cy="34" r="4.5" fill="#D99B59" stroke="#2B1E16" strokeWidth="2" />
                        </svg>
                    </div>
                    <span className="decoy-title">{pageText[lang].decoyTitle}</span>
                </button>
                <button type="button" className="primary-btn decoy-enter-btn" onClick={onEnter}>
                    {pageText[lang].decoyEnter}
                </button>
                <Link className="decoy-examiner-link" href="/admin">
                    {pageText[lang].examinerAccess}
                </Link>
            </div>
        </section>
    );
}