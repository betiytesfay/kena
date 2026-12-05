export type LangCode = "am" | "om" | "ti" | "so";
export type ViewName = "home" | "stories" | "report" | "places" | "admin";

export interface Story {
    num: string;
    cat: "help" | "healing" | "new";
    location: string;
    title: string;
    body: string;
    warm?: boolean;
}

export interface SupportPlace {
    id: number;
    status: string;
    name: string;
    service: string;
    distance: string;
    phone: string;
    top: string;
    left: string;
}

export interface Worker {
    initials: string;
    name: string;
    role: string;
    area: string;
    status: string;
}

export const translations: Record<
    LangCode,
    {
        brandTitle: string;
        brandSubtitle: string;
        exit: string;
        navHome: string;
        navStories: string;
        navReport: string;
        navPlaces: string;
        navAdmin: string;
        homeGreeting: string;
        homeHeading: string;
        homeSubtitle: string;
        listen: string;
        readKicker: string;
        readTitle: string;
        readDesc: string;
        startKicker: string;
        startTitle: string;
        startDesc: string;
        privacyTitle: string;
        privacyBody: string;
    }
> = {
    am: {
        brandTitle: "ሰላም",
        brandSubtitle: "የዕለት ጉዞ",
        exit: "ውጣ",
        navHome: "መነሻ",
        navStories: "ታሪኮች",
        navReport: "ጥቆማ",
        navPlaces: "አካባቢ",
        navAdmin: "አስተዳደር",
        homeGreeting: "ሰላም!",
        homeHeading: "ዛሬ እንዴት ነዎት?",
        homeSubtitle: "እዚህ ያለውን ጊዜ በራስዎ ፍጥነት ይውሰዱ።",
        listen: "አዳምጥ",
        readKicker: "ያንብቡ",
        readTitle: "ከእርስዎ ጋር ተመሳሳይነት ያላቸው እውነተኛ ታሪኮች",
        readDesc: "ሌሎች የተሻገሩበትን መንገድ ስማቸው ሳይገለጽ ይመልከቱ።",
        startKicker: "ይጀምሩ",
        startTitle: "ጥቆማ ለማድረግ እና ጉዳይዎን በድምጽ ወይም በጽሑፍ ለመላክ",
        startDesc: "በድምጽ በመቅዳት ወይም በመጻፍ በቀላሉ ያሳውቁ።",
        privacyTitle: "የእርስዎ ምርጫ፣ የእርስዎ ጊዜ",
        privacyBody: "ያለፈቃድዎ ምንም ነገር አይደረግም። በማንኛውም ጊዜ መውጣት ይችላሉ።",
    },
    om: {
        brandTitle: "ሰላም",
        brandSubtitle: "Imala Guyyaa",
        exit: "Ba'i",
        navHome: "Jalqaba",
        navStories: "Seenaawwan",
        navReport: "Gabaasa",
        navPlaces: "Iddoowwan",
        navAdmin: "Bulchiinsa",
        homeGreeting: "Nagaa!",
        homeHeading: "Har'a akkam jirtu?",
        homeSubtitle: "Yeroo as jiru saffisa keessaniin fayyadamaa.",
        listen: "Dhaggeeffadhu",
        readKicker: "Dubbisaa",
        readTitle: "Seenaawwan dhugaa kan isin fakkaatan",
        readDesc: "Karaa warri biroo ittiin darban maqaa malee ilaalaa.",
        startKicker: "Jalqabaa",
        startTitle: "Sagaleedhaan yookaan barreeffamaan gabaasa dhiyeessuuf",
        startDesc: "Salphaatti sagalee waraabaa yookaan barreessaa ergaa.",
        privacyTitle: "Filannoon keessan, yeroon keessan",
        privacyBody: "Heyyama keessan malee homaatu hin raawwatamu. Yeroo kamiyyuu ba'uu dandeessu.",
    },
    ti: {
        brandTitle: "ሰላም",
        brandSubtitle: "መዓልታዊ ጉዕዞ",
        exit: "ውጻእ",
        navHome: "መጀመርታ",
        navStories: "ታሪኻት",
        navReport: "ጸብጻብ",
        navPlaces: "ቦታታት",
        navAdmin: "ምምሕዳር",
        homeGreeting: "ሰላም!",
        homeHeading: "ሎሚ ከመይ ኣለኹም?",
        homeSubtitle: "ኣብዚ ዘሎ ግዜ ብናይ ርእስኹም ቅልጣፈ ተጠቀሙ።",
        listen: "ስማዕ",
        readKicker: "ኣንብቡ",
        readTitle: "ምስ እኹም ዝመሳሰሉ ሓቀኛ ታሪኻት",
        readDesc: "ካልኦት ዝሰገሩሉ መገዲ ብዘይ ስም ርኣዩ።",
        startKicker: "ጀምሩ",
        startTitle: "ጉዳይኩም ብድምጺ ወይ ብጽሑፍ ንምሕባር",
        startDesc: "ድምጺ ብምቕዳሕ ወይ ብምጽሓፍ ብቐሊሉ ስደዱ።",
        privacyTitle: "ምርጫኹም፣ ግዜኹም",
        privacyBody: "ብዘይ ፍቓድኩም ዝግበር የለን። ኣብ ዝኾነ ግዜ ክትወጹ ትኽእሉ።",
    },
    so: {
        brandTitle: "ሰላም",
        brandSubtitle: "Safarka Maalinta",
        exit: "Ka bax",
        navHome: "Bilow",
        navStories: "Sheekooyin",
        navReport: "Warbixin",
        navPlaces: "Goobaha",
        navAdmin: "Maamul",
        homeGreeting: "Nabad!",
        homeHeading: "Maanta sidee tahay?",
        homeSubtitle: "Waqtiga halkan ku jira qaado xawaarahaaga.",
        listen: "Dhageyso",
        readKicker: "Akhri",
        readTitle: "Sheekooyin run ah oo adiga kula mid ah",
        readDesc: "Fiiri jidka kuwa kale ku gudbeen iyagoo aan magac lahayn.",
        startKicker: "Bilow",
        startTitle: "Si aad cod ama qoraal ugu soo gudbiso warbixintaada",
        startDesc: "Si fudud cod u duub ama qor si aad u dirto.",
        privacyTitle: "Doorashadaada, waqtigaaga",
        privacyBody: "Oggolaansho la'aan waxba lama samaynayo. Waqti kasta waad ka bixi kartaa.",
    },
};

export const storiesData: Story[] = [
    {
        num: "፫1",
        cat: "help",
        location: "ከአዲስ አበባ · ከሁለት ወር በፊት",
        title: "ዝምታዬን የሰማች አንዲት ሰው",
        body: "ለመናገር ጊዜ ወስዶብኝ ነበር። በቅርቤ ያለው ማዕከል ስደርስ ግን ሳይፈርድብኝ አዳመጠኝ። ዛሬ ቀስ በቀስ ሕይወቴን እየመለስኩ ነው።",
    },
    {
        num: "፫2",
        cat: "healing",
        location: "ከባሕር ዳር · ከአምስት ወር በፊት",
        title: "እርዳታ መጠየቅ ጥንካሬ ነው",
        body: "በመጀመሪያ ለብቻዬ ነበር የምገነዘበው። አካባቢያዊ ድጋፍን ስጠይቅ ግን ብቻዬን እንዳልሆንኩ ተረዳሁ።",
        warm: true,
    },
    {
        num: "፫3",
        cat: "new",
        location: "ከሐዋሳ · ከስድስት ወራት በፊት",
        title: "አንድ ቀን በአንድ ጊዜ",
        body: "ከአስቸጋሪ ሁኔታ መውጣት እንደምችል ተማርኩ። ዛሬ በተስፋ ወደፊት እየተመለከትኩ ነው።",
    },
];

export const placesData: SupportPlace[] = [
    {
        id: 1,
        status: "ክፍት",
        name: "ጥቁር አንበሳ አንድ ማዕከል",
        service: "የጤና እና የድጋፍ ማዕከል",
        distance: "ልደታ · ከእርስዎ 2.1 ኪ.ሜ",
        phone: "0115511211",
        top: "24%",
        left: "32%",
    },
    {
        id: 2,
        status: "ሁልጊዜ",
        name: "አራዳ ፖሊስ ጣቢያ",
        service: "የሴቶችና ሕፃናት ጥበቃ",
        distance: "አራዳ · ከእርስዎ 3.1 ኪ.ሜ",
        phone: "991",
        top: "34%",
        left: "64%",
    },
    {
        id: 3,
        status: "ክፍት",
        name: "ዘውዲቱ ሆስፒታል",
        service: "የሕክምና እና ምክር አገልግሎት",
        distance: "ቂርቆስ · ከእርስዎ 4.1 ኪ.ሜ",
        phone: "0115518085",
        top: "58%",
        left: "78%",
    },
    {
        id: 4,
        status: "ክፍት",
        name: "ኮልፌ አንድ ማዕከል",
        service: "የተቀናጀ ድጋፍ ማዕከል",
        distance: "ኮልፌ · ከእርስዎ 5.1 ኪ.ሜ",
        phone: "0112791122",
        top: "70%",
        left: "50%",
    },
];

export const initialWorkers: Worker[] = [
    { initials: "ጥ", name: "ጥቁር አንበሳ አንድ ማዕከል", role: "የጤና እና የድጋፍ ማዕከል", area: "ልደታ", status: "ተገኝቷል" },
    { initials: "አ", name: "አራዳ ፖሊስ ጣቢያ", role: "የሴቶችና ሕፃናት ጥበቃ", area: "አራዳ", status: "ተገኝቷል" },
    { initials: "ዘ", name: "ዘውዲቱ ሆስፒታል", role: "የሕክምና እና ምክር አገልግሎት", area: "ቂርቆስ", status: "ተገኝቷል" },
    { initials: "ኮ", name: "ኮልፌ አንድ ማዕከል", role: "የተቀናጀ ድጋፍ ማዕከል", area: "ኮልፌ", status: "ተገኝቷል" },
];