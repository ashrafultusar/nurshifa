const ALLOWED_TAGS = new Set([
  "h2",
  "h3",
  "h4",
  "p",
  "br",
  "strong",
  "b",
  "em",
  "i",
  "u",
  "s",
  "mark",
  "hr",
  "ul",
  "ol",
  "li",
  "table",
  "colgroup",
  "col",
  "thead",
  "tbody",
  "tr",
  "th",
  "td",
  "img",
  "a",
  "span",
  "div",
  "blockquote",
]);

function escapeAttr(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function isSafeUrl(raw: string, allowRelative = true): boolean {
  const value = raw.trim();
  if (!value) return false;
  if (allowRelative && (value.startsWith("/") || value.startsWith("#"))) {
    return !value.startsWith("//");
  }
  try {
    const parsed = new URL(value);
    return (
      parsed.protocol === "https:" ||
      parsed.protocol === "http:" ||
      parsed.protocol === "tel:" ||
      parsed.protocol === "mailto:"
    );
  } catch {
    return false;
  }
}

function extractAttr(attrs: string, name: string): string | null {
  const regex = new RegExp(
    `(?:^|\\s)${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s"'=<>` +
      "`]+))",
    "i"
  );
  const match = attrs.match(regex);
  if (!match) return null;
  return (match[1] ?? match[2] ?? match[3] ?? "").trim();
}

function sanitizeClassAttr(rawClass: string | null): string | null {
  if (!rawClass) return null;
  // Allow only safe utility class tokens
  const tokens = rawClass
    .split(/\s+/)
    .filter((token) => /^[a-zA-Z0-9_:\-/[\].]+$/.test(token));
  return tokens.length > 0 ? tokens.join(" ") : null;
}

/**
 * Strips scripts, iframes, event handlers, and unsafe URLs from rich HTML
 * before storing in MongoDB or rendering in the storefront.
 */
export function sanitizeRichHtml(input: string, maxLength = 50000): string {
  if (typeof input !== "string") return "";

  // 1. Remove dangerous blocks entirely (with their contents)
  let html = input
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<(script|style|iframe|object|embed|svg|math|form|input|button|textarea|select)\b[\s\S]*?<\/\1>/gi, "")
    .replace(/<(script|style|iframe|object|embed|svg|math|form|input|button|textarea|select)\b[^>]*\/?>/gi, "");

  // 2. Filter tags & attributes
  html = html.replace(/<\/?([a-zA-Z0-9-]+)([^>]*)>/g, (fullMatch, rawTag, rawAttrs) => {
    const tag = rawTag.toLowerCase();
    if (!ALLOWED_TAGS.has(tag)) {
      return "";
    }

    const isClosing = fullMatch.startsWith("</");
    if (isClosing) {
      return `</${tag}>`;
    }

    const keptAttrs: string[] = [];
    const safeClass = sanitizeClassAttr(extractAttr(rawAttrs, "class"));
    if (safeClass) {
      keptAttrs.push(`class="${escapeAttr(safeClass)}"`);
    }

    if (tag === "a") {
      const href = extractAttr(rawAttrs, "href");
      if (href && isSafeUrl(href, true)) {
        keptAttrs.push(`href="${escapeAttr(href)}"`);
        if (/^https?:/i.test(href)) {
          keptAttrs.push(`target="_blank"`, `rel="noopener noreferrer"`);
        }
      }
    } else if (tag === "img") {
      const src = extractAttr(rawAttrs, "src");
      if (!src || !isSafeUrl(src, true) || src.startsWith("tel:") || src.startsWith("mailto:")) {
        return "";
      }
      keptAttrs.push(`src="${escapeAttr(src)}"`);
      const alt = extractAttr(rawAttrs, "alt");
      keptAttrs.push(`alt="${escapeAttr(alt ?? "Product description image")}"`);
      const title = extractAttr(rawAttrs, "title");
      if (title) {
        keptAttrs.push(`title="${escapeAttr(title)}"`);
      }
      const width = extractAttr(rawAttrs, "width");
      const height = extractAttr(rawAttrs, "height");
      if (width && /^\d+$/.test(width)) {
        keptAttrs.push(`width="${width}"`);
      }
      if (height && /^\d+$/.test(height)) {
        keptAttrs.push(`height="${height}"`);
      }
      keptAttrs.push(`loading="lazy"`, `decoding="async"`);
    } else if (tag === "td" || tag === "th") {
      const colspan = extractAttr(rawAttrs, "colspan");
      const rowspan = extractAttr(rawAttrs, "rowspan");
      if (colspan && /^\d+$/.test(colspan)) {
        keptAttrs.push(`colspan="${colspan}"`);
      }
      if (rowspan && /^\d+$/.test(rowspan)) {
        keptAttrs.push(`rowspan="${rowspan}"`);
      }
    }

    const selfClosing = tag === "br" || tag === "hr" || tag === "img";
    const attrStr = keptAttrs.length > 0 ? ` ${keptAttrs.join(" ")}` : "";
    return selfClosing ? `<${tag}${attrStr} />` : `<${tag}${attrStr}>`;
  });

  if (html.length > maxLength) {
    html = html.slice(0, maxLength);
  }
  return html.trim();
}
