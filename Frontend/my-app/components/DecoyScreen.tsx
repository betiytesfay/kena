"use client";

import Link from "next/link";
import { LangCode, pageText, translations } from "@/data/appData";

interface DecoyScreenProps {
    onEnter: () => void;
    lang: LangCode;
    onLanguageChange: (lang: LangCode) => void;
}

const coffeeSteps: Record<LangCode, { subtitle: string; steps: { num: string; title: string; desc: string }[] }> = {
    am: {
        subtitle: "ባህላዊ የኢትዮጵያ ቡና አፈላል ደረጃዎች እና ምክሮች",
        steps: [
            { num: "01", title: "ጥሬ ቡና ማጠብና መቁላት", desc: "ጥሬ ቡናውን በንጹሕ ውሃ አጥበው በብረት ምጣድ ላይ በቀስታ ይቁሉ።" },
            { num: "02", title: "መፍጨትና ጀበና ማዘጋጀት", desc: "የተቆላውን ቡና በሙቀጫ ወቅጠው በንጹሕ ጀበና ውስጥ ውሃ ያፍሉ።" },
            { num: "03", title: "ማፍላትና ማቅረብ", desc: "ቡናው ከፈላ በኋላ ለጥቂት ደቂቃ አርግተው በሲኒ ያቅርቡ።" },
        ],
    },
    om: {
        subtitle: "Tarkaanfiiwwan qophii buna aadaa Itoophiyaa",
        steps: [
            { num: "01", title: "Buna Dhiqachuu fi Akaawuu", desc: "Buna dheedhii qulqulleessanii eelee irratti suuta akaawuu." },
            { num: "02", title: "Daakuu fi Jabanaa Qopheessuu", desc: "Buna akaa'ame daakanii bishaan jabanaa keessatti danfisuu." },
            { num: "03", title: "Danfisuu fi Dhiyeessuu", desc: "Ergii danfee booda daqiiqaa muraasaaf boqochiisanii siiniin kennuu." },
        ],
    },
    ti: {
        subtitle: "ባህላዊ ኣሰራርሓ ቡን ኢትዮጵያን ምኽርታትን",
        steps: [
            { num: "01", title: "ምሕጻብን ምቕላውን", desc: "ጥረ ቡን ብጽሩይ ማይ ሓጺብኩም ብዝተመጣጠነ ሓዊ ብቐስታ ቅለውዎ።" },
            { num: "02", title: "ምጥሓንን ምድላው ጀበናን", desc: "ዝተቐለወ ቡን ጠሒንኩም ኣብ ጽሩይ ጀበና ማይ ኣፍልሑ።" },
            { num: "03", title: "ምፍላሕን ምቕራብን", desc: "ድሕሪ ምፍላሑ ንቑሩብ ደቓይቕ ኣዕሪፍኩም ብፍንጃል ኣቕርቡ።" },
        ],
    },
    so: {
        subtitle: "Tallaabooyinka diyaarinta qaxwada dhaqanka Itoobiya",
        steps: [
            { num: "01", title: "Dhaqidda iyo Dubista", desc: "Bunka cayriin nadiifi oo si tartiib ah ugu dub birta." },
            { num: "02", title: "Shiidda iyo Diyaarinta", desc: "Bunka la dubay shiid oo biyo ku karkari jebena nadiif ah." },
            { num: "03", title: "Karkarin iyo Soo Bandhigid", desc: "Markuu karkaro daqiiqado yar deji kadibna koob ku shub." },
        ],
    },
};

export default function DecoyScreen({ onEnter, lang, onLanguageChange }: DecoyScreenProps) {
    const content = coffeeSteps[lang];

    return (
        <section className="decoy-screen">
            <div className="decoy-page-wrap">
                <header className="decoy-topbar">
                    <div className="decoy-brand">
                        <span className="decoy-brand-dot" />
                        <span>{pageText[lang].decoyHeader}</span>
                    </div>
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
                </header>

                <div className="decoy-layout">
                    <div className="decoy-card">
                        <button
                            type="button"
                            className="decoy-trigger"
                            onClick={onEnter}
                            aria-label={pageText[lang].decoyTitle}
                        >
                            <h1 className="decoy-header">{pageText[lang].decoyHeader}</h1>
                            <div className="jebena-wrap">
                                <svg
                                    viewBox="0 0 200 230"
                                    width="165"
                                    height="190"
                                    fill="none"
                                    xmlns="http://www.w3.org/2000/svg"
                                >
                                    <ellipse cx="102" cy="204" rx="52" ry="12" fill="#C98A4B" stroke="#3B2A1E" strokeWidth="2.5" />
                                    <ellipse cx="102" cy="201" rx="42" ry="8" fill="#DFB26B" stroke="#3B2A1E" strokeWidth="2" />
                                    <path d="M126 112 C164 112, 166 168, 134 176" stroke="#3B2A1E" strokeWidth="11" strokeLinecap="round" />
                                    <path d="M126 112 C164 112, 166 168, 134 176" stroke="#5A4232" strokeWidth="5" strokeLinecap="round" />
                                    <path d="M74 148 C56 138, 46 118, 42 96 L52 94 C57 112, 66 126, 80 134 Z" fill="#463326" stroke="#2B1E16" strokeWidth="2.5" strokeLinejoin="round" />
                                    <circle cx="102" cy="156" r="46" fill="#463326" stroke="#2B1E16" strokeWidth="3" />
                                    <path d="M62 156 L78 144 L94 156 L110 144 L126 156 L142 144" stroke="#D99B59" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                                    <path d="M62 166 L78 154 L94 166 L110 154 L126 166 L142 154" stroke="#C98A4B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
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
                    </div>

                    <div className="decoy-guide">
                        <p className="decoy-guide-subtitle">{content.subtitle}</p>
                        <div className="decoy-steps">
                            {content.steps.map((step) => (
                                <article key={step.num} className="decoy-step-card">
                                    <span className="decoy-step-num">{step.num}</span>
                                    <div>
                                        <h3>{step.title}</h3>
                                        <p>{step.desc}</p>
                                    </div>
                                </article>
                            ))}
                        </div>
                    </div>
                </div>
                <div style={{ textAlign: "right" }}>
                    <Link href="/support" style={{ fontSize: "0.8rem", color: "#6b5d4f", textDecoration: "underline" }}>
                        {lang === "am"
                            ? "የባለሙያ መግቢያ"
                            : lang === "om"
                            ? "Seensa Hojjettootaa"
                            : lang === "ti"
                            ? "መእተዊ ሰራሕተኛታት"
                            : "Gelitaanka Shaqaalaha"}
                    </Link>
                </div>
            </div>
        </section>
    );
}