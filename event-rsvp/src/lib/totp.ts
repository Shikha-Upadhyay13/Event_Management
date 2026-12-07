import { createHash, randomBytes } from "crypto";
import { Secret, TOTP } from "otpauth";
import QRCode from "qrcode";

const ISSUER = "GatherCount";

export function generateTotpSecret(email: string) {
  const secret = new Secret({ size: 20 });
  const totp = new TOTP({
    issuer: ISSUER,
    label: email,
    algorithm: "SHA1",
    digits: 6,
    period: 30,
    secret,
  });

  return {
    secret: secret.base32,
    uri: totp.toString(),
  };
}

export function verifyTotpCode(secretBase32: string, code: string) {
  const cleaned = code.replace(/\s+/g, "");
  if (!/^\d{6}$/.test(cleaned)) {
    return false;
  }

  const totp = new TOTP({
    issuer: ISSUER,
    algorithm: "SHA1",
    digits: 6,
    period: 30,
    secret: Secret.fromBase32(secretBase32),
  });

  return totp.validate({ token: cleaned, window: 1 }) !== null;
}

export async function totpQrDataUrl(uri: string) {
  return QRCode.toDataURL(uri, {
    margin: 1,
    width: 220,
    color: {
      dark: "#1a2330",
      light: "#fffcf7",
    },
  });
}

export function generateBackupCodes(count = 8) {
  return Array.from({ length: count }, () =>
    randomBytes(4).toString("hex").toUpperCase(),
  );
}

export function hashBackupCode(code: string) {
  return createHash("sha256")
    .update(code.trim().toUpperCase())
    .digest("hex");
}

export function verifyBackupCode(
  code: string,
  hashedCodes: string[],
): { ok: boolean; remaining: string[] } {
  const hashed = hashBackupCode(code);
  const index = hashedCodes.indexOf(hashed);
  if (index < 0) {
    return { ok: false, remaining: hashedCodes };
  }
  return {
    ok: true,
    remaining: hashedCodes.filter((_, i) => i !== index),
  };
}
