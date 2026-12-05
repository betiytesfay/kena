import { Suspense } from "react";
import { cookies } from "next/headers";
import PublicApp from "@/components/PublicApp";
import type { LangCode } from "@/data/appData";

const languageCodes: LangCode[] = ["am", "om", "ti", "so"];

async function PublicAppWithLanguage() {
    const cookieStore = await cookies();
    const savedLanguage = cookieStore.get("kena-language")?.value;
    const initialLanguage = languageCodes.includes(savedLanguage as LangCode)
        ? savedLanguage as LangCode
        : "am";

    return <PublicApp initialLanguage={initialLanguage} />;
}

export default function Page() {
    return (
        <Suspense fallback={<PublicApp initialLanguage="am" />}>
            <PublicAppWithLanguage />
        </Suspense>
    );
}
