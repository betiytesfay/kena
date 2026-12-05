const SupportTeam = require('../models/SupportTeam');
const env = require('../config/env');

const NEED_KEYWORDS = [
    { type: 'legal', words: ['legal', 'lawyer', 'court', 'ewla', 'ሕግ', 'ጠበቃ', 'ፍርድ', 'seera', 'ሕጊ', 'sharci'] },
    { type: 'healthcare', words: ['health', 'medical', 'hospital', 'doctor', 'clinic', 'ሕክምና', 'ሆስፒታል', 'ሐኪም', 'fayyaa', 'ጥዕና', 'caafimaad'] },
    { type: 'shelter', words: ['shelter', 'house', 'safe', 'stay', 'sleep', 'awsad', 'መጠለያ', 'ቤት', 'ማደሪያ', 'iddoo', 'መዕቆቢ', 'hoy'] },
    { type: 'psychosocial', words: ['counsel', 'mental', 'trauma', 'talk', 'sad', 'scared', 'ስነ-ልቦና', 'ምክር', 'ጭንቀት', 'sammuu', 'ምኽሪ', 'la-tashi'] },
    { type: 'police', words: ['police', 'crime', 'report', 'ፖሊስ', 'poolisii', 'boolis'] },
    { type: 'hotline', words: ['hotline', 'call', 'phone', 'ስልክ', 'መስመር', 'bilbila', 'wac'] },
];

const REGION_KEYWORDS = [
    { region: 'Addis Ababa', words: ['addis', 'ababa', 'አዲስ', 'አበባ', 'finfinnee', 'bole', 'kirkos', 'yeka', 'arada', 'lideta', 'ቦሌ', 'ቂርቆስ', 'ልደታ', 'አራዳ'] },
    { region: 'Oromia', words: ['oromia', 'adama', 'nazret', 'ኦሮሚያ', 'አዳማ', 'adaamaa', 'bishoftu', 'jimma'] },
];

const EMERGENCY_WORDS = ['emergency', 'danger', 'urgent', 'help now', 'bleeding', 'hurt', 'ድንገተኛ', 'አደጋ', 'አሁን', '991', 'hatattamaa', 'ህጹጽ', 'degdeg'];

function detectNeed(text) {
    const lower = text.toLowerCase();
    for (const entry of NEED_KEYWORDS) {
        if (entry.words.some((w) => lower.includes(w))) return entry.type;
    }
    return null;
}

function detectRegion(text) {
    const lower = text.toLowerCase();
    for (const entry of REGION_KEYWORDS) {
        if (entry.words.some((w) => lower.includes(w))) return entry.region;
    }
    return null;
}

function isEmergency(text) {
    const lower = text.toLowerCase();
    return EMERGENCY_WORDS.some((w) => lower.includes(w));
}

function buildReply({ lang, services, emergency, need, region }) {
    if (lang === 'om') {
        if (emergency) {
            return 'Yoo balaa hatattamaa keessa jirtan, amma 991 (Poolisii) ykn 7711 (Gargaarsa Seeraa) bilbilaa. Tajaajiloonni kunis isin gargaaruuf qophii dha:';
        }
        if (services.length > 0) {
            return 'Bakka fi fedhii keessan irratti hundaa’uun tajaajiloonni deeggarsaa mirkanaa’an kunooti:';
        }
        return 'Asitti nagaa qabdu. Maal akka barbaaddan (seera, fayyaa, iddoo eegumsaa, ykn gorsa) fi magaalaa keessan natti himaa.';
    }
    if (lang === 'ti') {
        if (emergency) {
            return 'ኣብ ህጹጽ ሓደጋ እንተሃሊኹም ሕጂ ናብ 991 (ፖሊስ) ወይ 7711 (ነጻ ሕጋዊ ሓገዝ) ደውሉ። እዞም ኣገልግሎታት እውን ክሕግዙኹም ይኽእሉ:';
        }
        if (services.length > 0) {
            return 'ብመሰረት ቦታኹምን ድሌትኩምን እዞም ዝተረጋገጹ ኣገልግሎታት ደገፍ ኣለዉ:';
        }
        return 'ኣብዚ ብደሓን ኣለኹም። እንታይ ዓይነት ሓገዝ ከም እትደልዩ (ሕጊ፣ ሕክምና፣ መዕቆቢ ወይ ምኽሪ) ከምኡውን ከተማኹም ንገሩኒ።';
    }
    if (lang === 'so') {
        if (emergency) {
            return 'Haddii aad ku jirto khatar degdeg ah, hadda wac 991 (Booliska) ama 7711 (Kaalmada Sharciga). Adeegyadan sidoo kale waa diyaar:';
        }
        if (services.length > 0) {
            return 'Iyadoo ku saleysan goobtaada iyo baahidaada, kuwan waa adeegyada taageerada ee la xaqiijiyay:';
        }
        return 'Halkan waad ku ammaan tahay. Ii sheeg nooca caawimaadda aad rabto (sharci, caafimaad, hoy, ama la-tashi) iyo magaaladaada.';
    }

    if (emergency) {
        return 'አስቸኳይ አደጋ ውስጥ ከሆኑ እባክዎ አሁኑኑ ወደ 991 (ፖሊስ) ወይም 7711 (ነፃ የሕግ ድጋፍ) ይደውሉ። የሚከተሉት የተረጋገጡ አገልግሎቶችም ዝግጁ ናቸው፦';
    }
    if (services.length > 0) {
        const scope = region ? `በ${region}` : need ? 'ለጥያቄዎ' : 'በአቅራቢያዎ';
        return `${scope} የተገኙ የተረጋገጡ የድጋፍ አገልግሎቶች እነሆ። በቀጥታ መደወል ወይም መጎብኘት ይችላሉ፦`;
    }
    return 'እዚህ ደህና ነዎት። ምን ዓይነት እርዳታ እንደሚፈልጉ (የሕግ ድጋፍ፣ ሕክምና፣ መጠለያ ወይም የስነ-ልቦና ምክር) እና ያሉበትን ከተማ ይንገሩኝ።';
}

function outOfBoundsMessage(lang) {
    if (lang === 'om') return "Waa'ee kanaa hin beeku, maaloo garee deeggarsaa keenya qunnamaa.";
    if (lang === 'ti') return 'ብዛዕባ እዚ ኣይፈልጥን እየ፣ በጃኹም ናብ ጉጅለ ደገፍና ተወከሱ።';
    if (lang === 'so') return 'Arrintan waxba kama ogi, fadlan la xiriir kooxdayada taageerada.';
    return 'ስለዚህ ጉዳይ አላውቅም፤ እባክዎ የድጋፍ ቡድናችንን ያግኙ።';
}

function trialEndedMessage(lang) {
    if (lang === 'om') {
        return 'Yeroon yaalii AI bilisaa xumurameera. Maaloo tajaajila deeggarsaa armaan gadii kallattiin fayyadamaa.';
    }
    if (lang === 'ti') {
        return 'ናይ ነጻ AI ፈተነ ግዜ ተወዲኡ ኣሎ። በጃኹም ነዞም ኣብ ታሕቲ ዘለዉ ኣገልግሎታት ብቐጥታ ተጠቐሙ።';
    }
    if (lang === 'so') {
        return 'Mudadii tijaabada bilaashka ah ee AI way dhammaatay. Fadlan si toos ah u isticmaal adeegyada hoose.';
    }
    return 'የነፃ የAI ሙከራ ጊዜ አልቋል። እባክዎ ከታች ያሉትን የተረጋገጡ የድጋፍ አገልግሎቶች በቀጥታ ይጠቀሙ።';
}

async function chatWithAssistant(req, res, next) {
    try {
        const { message = '', lang = 'am' } = req.body;
        const trimmed = typeof message === 'string' ? message.trim() : '';
        if (!trimmed) {
            return res.status(400).json({ error: 'Message is required.' });
        }

        const need = detectNeed(trimmed);
        const region = detectRegion(trimmed);
        const emergency = isEmergency(trimmed);

        let services = await SupportTeam.findActive({
            region,
            serviceType: need,
            is247: emergency ? true : null,
        });

        if (services.length === 0 && (region || need)) {
            services = await SupportTeam.findActive({ serviceType: need });
        }
        if (services.length === 0) {
            services = await SupportTeam.findActive({});
        }

        const recommended = services.slice(0, 3).map((s) => ({
            id: s.id,
            name: lang === 'en' ? s.name_en : s.name_am || s.name_en,
            serviceType: s.service_type,
            city: s.city,
            region: s.region,
            phone: s.phone,
            hours: s.hours,
            is247: s.is_24_7,
        }));

        if (!env.addisApiKey) {
            return res.status(503).json({
                reply: trialEndedMessage(lang),
                trialEnded: true,
                emergency,
                provider: 'addis-ai',
                services: recommended,
            });
        }

        try {
            const servicesContext = recommended
                .map((s) => `- ${s.name} (${s.serviceType}) in ${s.city}, ${s.region}, Phone: ${s.phone || 'N/A'}, Hours: ${s.hours || 'N/A'}`)
                .join('\n');

            const outOfScopeReply = outOfBoundsMessage(lang);
            const addisRes = await fetch('https://api.addisassistant.com/api/v1/chat_generate', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'x-api-key': env.addisApiKey,
                },
                body: JSON.stringify({
                    prompt: trimmed,
                    target_language: ['am', 'om'].includes(lang) ? lang : 'am',
                    persona: 'You are Kena, a calm, confidential, trauma-informed support assistant for women in Ethiopia.',
                    system: `You ONLY help with gender-based violence (GBV) support, safety, emotional comfort, legal aid, healthcare, shelter, and reporting in Ethiopia.
If the user's message is off-topic or outside this boundary (such as coding, math, weather, general trivia, sports, politics, or unrelated topics), do NOT answer it—reply ONLY with this exact sentence: "${outOfScopeReply}"
Never ask for real names. If emergency, tell them to call 991 (Police) or 7711 (EWLA). Only reference these verified services from our database:\n${servicesContext}`,
                    generation_config: {
                        temperature: 0.3,
                        maxOutputTokens: 350,
                    },
                }),
            });

            if (addisRes.ok) {
                const addisData = await addisRes.json();
                if (addisData?.response_text) {
                    return res.json({
                        reply: addisData.response_text,
                        emergency,
                        provider: 'addis-ai',
                        services: recommended,
                    });
                }
            }
        } catch {
            // Fall through to trial-ended notice
        }

        return res.status(503).json({
            reply: trialEndedMessage(lang),
            trialEnded: true,
            emergency,
            provider: 'addis-ai',
            services: recommended,
        });
    } catch (err) {
        return next(err);
    }
}

module.exports = {
    chatWithAssistant,
};
