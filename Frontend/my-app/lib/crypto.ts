import {
    createCipheriv,
    createDecipheriv,
    randomBytes,
    scrypt as callbackScrypt,
    timingSafeEqual,
} from "node:crypto";

const PASSWORD_KEY_LENGTH = 64;

function derivePassword(password: string, salt: Buffer): Promise<Buffer> {
    return new Promise((resolve, reject) => {
        callbackScrypt(password, salt, PASSWORD_KEY_LENGTH, (error, key) => {
            if (error) reject(error);
            else resolve(key);
        });
    });
}

export async function hashPassword(password: string) {
    const salt = randomBytes(16);
    const key = await derivePassword(password, salt);
    return `scrypt$${salt.toString("base64url")}$${key.toString("base64url")}`;
}

export async function verifyPassword(password: string, encoded: string) {
    const [algorithm, saltText, keyText, extra] = encoded.split("$");
    if (algorithm !== "scrypt" || !saltText || !keyText || extra) return false;

    const salt = Buffer.from(saltText, "base64url");
    const expected = Buffer.from(keyText, "base64url");
    if (salt.length !== 16 || expected.length !== PASSWORD_KEY_LENGTH) return false;

    const actual = await derivePassword(password, salt);
    return timingSafeEqual(actual, expected);
}

function encryptionKey() {
    const value = process.env.STORY_ENCRYPTION_KEY;
    if (!value) {
        throw new Error("STORY_ENCRYPTION_KEY is required for report encryption.");
    }

    const key = Buffer.from(value, "base64");
    if (key.length !== 32) {
        throw new Error("STORY_ENCRYPTION_KEY must be a base64-encoded 32-byte key.");
    }
    return key;
}

export function encryptSensitive(value: string) {
    const iv = randomBytes(12);
    const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
    const ciphertext = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
    return Buffer.concat([iv, cipher.getAuthTag(), ciphertext]);
}

export function decryptSensitive(value: Buffer) {
    if (value.length < 28) throw new Error("Encrypted report data is malformed.");
    const iv = value.subarray(0, 12);
    const authTag = value.subarray(12, 28);
    const ciphertext = value.subarray(28);
    const decipher = createDecipheriv("aes-256-gcm", encryptionKey(), iv);
    decipher.setAuthTag(authTag);
    return Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString("utf8");
}
