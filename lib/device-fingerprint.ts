import crypto from "node:crypto";

export const DEVICE_COOKIE_NAME = "nurshifa_did";
export const DEVICE_COOKIE_MAX_AGE = 60 * 60 * 24 * 30; // 30 days

function getSigningSecret(): string {
  return process.env.AUTH_SECRET || "nurshifa-device-secret";
}

function signDeviceId(deviceId: string): string {
  return crypto
    .createHmac("sha256", getSigningSecret())
    .update(deviceId)
    .digest("hex");
}

function sha256Short(value: string): string {
  return crypto
    .createHash("sha256")
    .update(`${getSigningSecret()}:${value}`)
    .digest("hex")
    .slice(0, 32);
}

function safeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  try {
    return crypto.timingSafeEqual(Buffer.from(a, "hex"), Buffer.from(b, "hex"));
  } catch {
    return false;
  }
}

export interface DeviceIdentity {
  rawDeviceId: string;
  signedCookieValue: string;
  deviceHash: string;
  clientDeviceTokenHash: string;
  shouldSetCookie: boolean;
}

export function resolveDeviceIdentityFromCookieValue(
  existingCookieValue: string | undefined,
  clientDeviceToken?: string
): DeviceIdentity {
  const existingCookie = existingCookieValue ?? "";
  let verifiedDeviceId = "";
  let shouldSetCookie = true;

  if (existingCookie.includes(".")) {
    const [idPart, sigPart] = existingCookie.split(".");
    if (idPart && sigPart && safeEqualHex(sigPart, signDeviceId(idPart))) {
      verifiedDeviceId = idPart;
      shouldSetCookie = false;
    }
  }

  const rawDeviceId = verifiedDeviceId || crypto.randomUUID();
  const signedCookieValue = `${rawDeviceId}.${signDeviceId(rawDeviceId)}`;
  const deviceHash = sha256Short(`cookie:${rawDeviceId}`);

  const trimmedClientToken = (clientDeviceToken ?? "").trim();
  const clientDeviceTokenHash =
    trimmedClientToken.length >= 8
      ? sha256Short(`client:${trimmedClientToken}`)
      : "";

  return {
    rawDeviceId,
    signedCookieValue,
    deviceHash,
    clientDeviceTokenHash,
    shouldSetCookie,
  };
}
