import crypto from "crypto";
import QRCode from "qrcode";

export function createQrToken(): string {
  return `ALCI_${crypto.randomBytes(32).toString("base64url")}`;
}

export function hashQrToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export async function createQrImage(token: string): Promise<string> {
  return QRCode.toDataURL(token, { width: 320, margin: 2 });
}

export function encryptQrToken(token: string): string {
  const secret = process.env.SESSION_SECRET;
  if (!secret) throw new Error("SESSION_SECRET is not configured");
  const key = crypto.createHash("sha256").update(secret).digest();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(token, "utf8"), cipher.final()]);
  return `${iv.toString("base64url")}.${cipher.getAuthTag().toString("base64url")}.${encrypted.toString("base64url")}`;
}

export function decryptQrToken(payload: string): string {
  const secret = process.env.SESSION_SECRET;
  if (!secret) throw new Error("SESSION_SECRET is not configured");
  const [ivPart, tagPart, encryptedPart] = payload.split(".");
  const key = crypto.createHash("sha256").update(secret).digest();
  const decipher = crypto.createDecipheriv("aes-256-gcm", key, Buffer.from(ivPart, "base64url"));
  decipher.setAuthTag(Buffer.from(tagPart, "base64url"));
  return Buffer.concat([decipher.update(Buffer.from(encryptedPart, "base64url")), decipher.final()]).toString("utf8");
}
