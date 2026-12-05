import { cookies } from "next/headers";
import PublicApp from "@/components/PublicApp";
import type { LangCode } from "@/data/appData";

const languageCodes: LangCode[] = ["am", "om", "ti", "so"];

export default async function Page() {
    const cookieStore = await cookies();
    const savedLanguage = cookieStore.get("kena-language")?.value;
    const initialLanguage = languageCodes.includes(savedLanguage as LangCode)
        ? savedLanguage as LangCode
        : "am";

    return <PublicApp initialLanguage={initialLanguage} />;
}
