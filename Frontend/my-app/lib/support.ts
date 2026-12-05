export const supportServiceTypes = [
    "legal",
    "healthcare",
    "psychosocial",
    "shelter",
    "police",
    "hotline",
] as const;

export type SupportServiceType = (typeof supportServiceTypes)[number];

export interface SupportContactInput {
    organizationNameAm: string;
    organizationNameEn: string;
    contactPerson: string | null;
    phone: string | null;
    email: string | null;
    address: string | null;
    region: string;
    city: string;
    serviceType: SupportServiceType;
    descriptionAm: string | null;
    descriptionEn: string | null;
    verified: boolean;
    isActive: boolean;
}

export function normalizeEthiopianPhone(raw: string): string | null {
    const cleaned = raw.replace(/[\s()-]/g, "");
    if (!cleaned) return null;
    if (/^0[79]\d{8}$/.test(cleaned)) {
        return `+251${cleaned.slice(1)}`;
    }
    if (/^(?:\+251\d{9}|\d{3,4})$/.test(cleaned)) {
        return cleaned;
    }
    return null;
}

function optionalText(value: unknown, maxLength: number) {
    if (value === undefined || value === null || value === "") return null;
    if (typeof value !== "string" || value.trim().length > maxLength) return undefined;
    return value.trim() || null;
}

export function parseSupportContact(value: unknown): SupportContactInput | null {
    if (!value || typeof value !== "object") return null;
    const body = value as Record<string, unknown>;
    const organizationNameAm = typeof body.organizationNameAm === "string" ? body.organizationNameAm.trim() : "";
    const organizationNameEn = typeof body.organizationNameEn === "string" ? body.organizationNameEn.trim() : "";
    const region = typeof body.region === "string" ? body.region.trim() : "";
    const city = typeof body.city === "string" ? body.city.trim() : "";
    const phoneText = optionalText(body.phone, 20);
    const contactPerson = optionalText(body.contactPerson, 120);
    const email = optionalText(body.email, 254);
    const address = optionalText(body.address, 300);
    const descriptionAm = optionalText(body.descriptionAm, 1000);
    const descriptionEn = optionalText(body.descriptionEn, 1000);
    const serviceType = body.serviceType;
    const isActive = body.isActive === undefined ? true : body.isActive;

    if (
        organizationNameAm.length < 2 ||
        organizationNameAm.length > 200 ||
        organizationNameEn.length < 2 ||
        organizationNameEn.length > 200 ||
        !region ||
        region.length > 120 ||
        !city ||
        city.length > 120 ||
        phoneText === undefined ||
        phoneText === null ||
        contactPerson === undefined ||
        email === undefined ||
        address === undefined ||
        descriptionAm === undefined ||
        descriptionEn === undefined ||
        (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) ||
        (serviceType !== "legal" &&
            serviceType !== "healthcare" &&
            serviceType !== "psychosocial" &&
            serviceType !== "shelter" &&
            serviceType !== "police" &&
            serviceType !== "hotline") ||
        typeof body.verified !== "boolean" ||
        typeof isActive !== "boolean"
    ) {
        return null;
    }

    const phone = phoneText ? normalizeEthiopianPhone(phoneText) : null;
    if (phoneText && !phone) return null;

    return {
        organizationNameAm,
        organizationNameEn,
        contactPerson,
        phone,
        email,
        address,
        region,
        city,
        serviceType,
        descriptionAm,
        descriptionEn,
        verified: body.verified,
        isActive,
    };
}
