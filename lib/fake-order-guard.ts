import crypto from "node:crypto";
import {
  AdminSettingsConfig,
  countRecentOrdersForGuard,
  getAdminSettings,
  recordBlockedOrderAttempt,
} from "@/db/store";
import {
  DeviceIdentity,
  resolveDeviceIdentityFromCookieValue,
} from "@/lib/device-fingerprint";
import { BD_PHONE_REGEX } from "@/lib/validation";

const DUMMY_NAMES = new Set([
  "test",
  "testing",
  "demo",
  "fake",
  "asdf",
  "qwerty",
  "abcd",
  "xyz",
  "xxx",
  "aaa",
  "none",
  "null",
]);

const FAKE_PHONE_PATTERNS = [
  /^01[3-9](\d)\1{7}$/,
  /^01[3-9]12345678$/,
  /^01[3-9]87654321$/,
  /^01[3-9]01234567$/,
  /^01[3-9]98765432$/,
  /^01[3-9](\d{2})\1{3}$/,
];

const BANGLA_DIGIT_MAP: Record<string, string> = {
  "০": "0",
  "১": "1",
  "২": "2",
  "৩": "3",
  "৪": "4",
  "৫": "5",
  "৬": "6",
  "৭": "7",
  "৮": "8",
  "৯": "9",
};

export function normalizeBdPhone(raw: string): string {
  const ascii = raw.replace(/[০-৯]/g, (d) => BANGLA_DIGIT_MAP[d] ?? d);
  const digits = ascii.replace(/[^\d]/g, "");
  if (digits.startsWith("8801") && digits.length === 13) {
    return digits.slice(2);
  }
  return digits;
}

export function hashClientIp(forwardedFor?: string | null, realIp?: string | null): string {
  const rawIp = forwardedFor?.split(",")[0]?.trim() || realIp?.trim() || "";
  if (!rawIp) return "";

  const salt = process.env.AUTH_SECRET || "nurshifa-guard-salt";
  return crypto
    .createHash("sha256")
    .update(`${salt}:${rawIp}`)
    .digest("hex")
    .slice(0, 24);
}

export interface FakeOrderEvaluation {
  allowed: boolean;
  normalizedPhone: string;
  ipHash: string;
  deviceIdentity: DeviceIdentity;
  reason?: string;
  userMessage?: string;
}

export async function evaluateFakeOrder(input: {
  customerName: string;
  phone: string;
  address: string;
  honeypot?: string;
  deviceToken?: string;
  deviceCookieValue?: string;
  forwardedFor?: string | null;
  realIp?: string | null;
  preloadedSettings?: AdminSettingsConfig;
  deferBlockedLog?: (attempt: {
    phone: string;
    customerName: string;
    address: string;
    reason: string;
    detail: string;
    ipHash: string;
  }) => void;
}): Promise<FakeOrderEvaluation> {
  const normalizedPhone = normalizeBdPhone(input.phone);
  const ipHash = hashClientIp(input.forwardedFor, input.realIp);
  const deviceIdentity = resolveDeviceIdentityFromCookieValue(
    input.deviceCookieValue,
    input.deviceToken
  );
  const settings = input.preloadedSettings ?? (await getAdminSettings());

  if (!settings.fakeOrderGuardEnabled) {
    return { allowed: true, normalizedPhone, ipHash, deviceIdentity };
  }

  const block = async (
    reason: string,
    detail: string,
    userMessage: string
  ): Promise<FakeOrderEvaluation> => {
    const attemptPayload = {
      phone: normalizedPhone || input.phone,
      customerName: input.customerName,
      address: input.address,
      reason,
      detail,
      ipHash,
    };
    if (input.deferBlockedLog) {
      input.deferBlockedLog(attemptPayload);
    } else {
      await recordBlockedOrderAttempt(attemptPayload);
    }
    return {
      allowed: false,
      normalizedPhone,
      ipHash,
      deviceIdentity,
      reason,
      userMessage,
    };
  };

  if (input.honeypot && input.honeypot.trim().length > 0) {
    return block(
      "HONEYPOT_BOT",
      "Hidden bot trap field was populated",
      "অর্ডারটি সিস্টেম দ্বারা ব্লক করা হয়েছে।"
    );
  }

  if (!BD_PHONE_REGEX.test(normalizedPhone)) {
    return block(
      "INVALID_PHONE",
      `Invalid BD phone format: ${input.phone}`,
      "সঠিক ১১ ডিজিটের বাংলাদেশি মোবাইল নম্বর দিন (01xxxxxxxxx)।"
    );
  }

  if (
    settings.blockedPhones.includes(normalizedPhone) ||
    (ipHash && settings.blockedIpHashes.includes(ipHash))
  ) {
    return block(
      "BLACKLISTED",
      `Blacklisted phone (${normalizedPhone}) or IP`,
      "নিরাপত্তার কারণে এই নম্বর থেকে অর্ডার সাময়িকভাবে বন্ধ রয়েছে। হটলাইনে যোগাযোগ করুন।"
    );
  }

  if (
    settings.blockRepeatedDigits &&
    FAKE_PHONE_PATTERNS.some((pattern) => pattern.test(normalizedPhone))
  ) {
    return block(
      "FAKE_PHONE_PATTERN",
      `Suspicious fake/sequential phone pattern: ${normalizedPhone}`,
      "অনুগ্রহ করে আপনার সঠিক ও সচল মোবাইল নম্বর ব্যবহার করুন।"
    );
  }

  const cleanName = input.customerName.trim().toLowerCase();
  const isAllDigitsOrSymbols = /^[\d\W_]+$/.test(input.customerName.trim());
  const isRepeatingSameChar = /^(.)\1{2,}$/i.test(cleanName.replace(/\s+/g, ""));
  if (
    cleanName.length < 2 ||
    isAllDigitsOrSymbols ||
    isRepeatingSameChar ||
    DUMMY_NAMES.has(cleanName)
  ) {
    return block(
      "INVALID_CUSTOMER_DATA",
      `Rejected suspicious customer name: "${input.customerName}"`,
      "অনুগ্রহ করে আপনার সঠিক পূর্ণ নাম লিখুন।"
    );
  }

  const cleanAddress = input.address.trim();
  const addressIsOnlyDigits = /^[\d\s\-,.]+$/.test(cleanAddress);
  if (cleanAddress.length < 6 || addressIsOnlyDigits) {
    return block(
      "INVALID_CUSTOMER_DATA",
      `Rejected suspicious address: "${cleanAddress}"`,
      "অনুগ্রহ করে বাসা/রোড/এলাকাসহ সঠিক ডেলিভারি ঠিকানা লিখুন।"
    );
  }

  const { inCooldown, count24h, deviceOrderCount24h } =
    await countRecentOrdersForGuard({
      normalizedPhone,
      ipHash,
      deviceHash: deviceIdentity.deviceHash,
      clientDeviceTokenHash: deviceIdentity.clientDeviceTokenHash,
      cooldownMinutes: settings.cooldownMinutes,
    });

  if (settings.oneOrderPerDevice24h && deviceOrderCount24h >= 1) {
    return block(
      "DEVICE_24H_LIMIT",
      `Blocked repeat order from same device within 24h (${normalizedPhone})`,
      `একটি ডিভাইস থেকে ২৪ ঘণ্টার মধ্যে মাত্র ১টি অর্ডার করা যায়। নতুন অর্ডার বা পরিবর্তনের জন্য হটলাইনে (${settings.hotlineDisplay}) কল করুন।`
    );
  }

  if (inCooldown) {
    return block(
      "DUPLICATE_COOLDOWN",
      `Blocked duplicate order within ${settings.cooldownMinutes}m cooldown (${normalizedPhone})`,
      `একই নম্বর বা ডিভাইস থেকে কিছুক্ষণ আগেই একটি অর্ডার করা হয়েছে। অনুগ্রহ করে ${settings.cooldownMinutes} মিনিট পর চেষ্টা করুন অথবা হটলাইনে কল করুন।`
    );
  }

  if (count24h >= settings.maxOrdersPer24h) {
    return block(
      "DAILY_LIMIT_EXCEEDED",
      `Exceeded ${settings.maxOrdersPer24h} orders/24h limit (${normalizedPhone})`,
      "আজকের সর্বোচ্চ অর্ডার সীমা পূর্ণ হয়েছে। অতিরিক্ত অর্ডারের জন্য অনুগ্রহ করে হটলাইনে কল করুন।"
    );
  }

  return { allowed: true, normalizedPhone, ipHash, deviceIdentity };
}
