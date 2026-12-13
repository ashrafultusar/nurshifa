export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const BD_PHONE_REGEX = /^(\+?88)?01[3-9]\d{8}$/;

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function validatePasswordStrength(password: string): string | null {
  if (password.length < 8) {
    return "Password must be at least 8 characters long.";
  }
  if (!/[A-Z]/.test(password)) {
    return "Password must include at least one uppercase letter.";
  }
  if (!/[a-z]/.test(password)) {
    return "Password must include at least one lowercase letter.";
  }
  if (!/\d/.test(password)) {
    return "Password must include at least one number.";
  }
  return null;
}

export function sanitizeText(value: unknown, maxLength = 240): string {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, maxLength);
}

/**
 * Formats a phone number string into a clean `tel:` URI.
 */
export function buildTelHref(rawPhone: string): string {
  const cleaned = rawPhone.replace(/[^\d+]/g, "");
  return cleaned ? `tel:${cleaned}` : "#";
}

/**
 * Formats a phone number (or existing URL) into a `https://wa.me/...` link,
 * normalizing Bangladesh local numbers (leading 0 -> 880), with optional prefilled text.
 */
export function buildWhatsAppHref(
  rawPhoneOrUrl: string,
  prefillMessage?: string
): string {
  const trimmed = rawPhoneOrUrl.trim();
  let baseUrl = "https://wa.me/";
  if (trimmed.startsWith("https://") || trimmed.startsWith("http://")) {
    baseUrl = trimmed;
  } else {
    let digits = trimmed.replace(/\D/g, "");
    if (digits.startsWith("00")) {
      digits = digits.slice(2);
    }
    if (digits.startsWith("0")) {
      digits = `88${digits}`;
    }
    baseUrl = digits ? `https://wa.me/${digits}` : "https://wa.me/";
  }

  const msg = prefillMessage?.trim();
  if (!msg || baseUrl.includes("text=")) {
    return baseUrl;
  }
  const sep = baseUrl.includes("?") ? "&" : "?";
  return `${baseUrl}${sep}text=${encodeURIComponent(msg)}`;
}
