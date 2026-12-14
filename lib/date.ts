export const STORE_TIMEZONE = "Asia/Dhaka";

const DATETIME_FORMATTER = new Intl.DateTimeFormat("en-US", {
  timeZone: STORE_TIMEZONE,
  year: "numeric",
  month: "short",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hour12: true,
});

const DAY_KEY_FORMATTER = new Intl.DateTimeFormat("en-US", {
  timeZone: STORE_TIMEZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const SHORT_DAY_FORMATTER = new Intl.DateTimeFormat("en-US", {
  timeZone: STORE_TIMEZONE,
  month: "short",
  day: "numeric",
});

export function parseDateValue(value: string | Date | null | undefined): Date | null {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function partsMap(
  formatter: Intl.DateTimeFormat,
  date: Date
): Partial<Record<Intl.DateTimeFormatPartTypes, string>> {
  const map: Partial<Record<Intl.DateTimeFormatPartTypes, string>> = {};
  for (const part of formatter.formatToParts(date)) {
    map[part.type] = part.value;
  }
  return map;
}

/**
 * Formats a timestamp deterministically in Bangladesh Standard Time (Asia/Dhaka)
 * as "14 Dec 2026, 10:59 PM" so server (UTC) and client always match.
 */
export function formatDashboardDateTime(
  value: string | Date | null | undefined,
  fallback = "—"
): string {
  const date = parseDateValue(value);
  if (!date) {
    return typeof value === "string" && value.trim() ? value : fallback;
  }

  const parts = partsMap(DATETIME_FORMATTER, date);
  const day = parts.day ?? "";
  const month = parts.month ?? "";
  const year = parts.year ?? "";
  const hour = parts.hour ?? "";
  const minute = parts.minute ?? "";
  const period = (parts.dayPeriod ?? "").toUpperCase();

  return `${day} ${month} ${year}, ${hour}:${minute}${period ? ` ${period}` : ""}`;
}

export function getStoreDayKey(date: Date): string {
  const parts = partsMap(DAY_KEY_FORMATTER, date);
  return `${parts.year}-${parts.month}-${parts.day}`;
}

export function getStoreShortDayLabel(date: Date): string {
  const parts = partsMap(SHORT_DAY_FORMATTER, date);
  return `${parts.month} ${parts.day}`;
}
