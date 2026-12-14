import type { ProductRichDescription } from "@/data/product";

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function startsWithEmoji(text: string): boolean {
  return /^[\u{1F300}-\u{1FAFF}\u2600-\u27BF✅❌🔹📦⏱️📞📧🌿⚖️🧾👩‍⚕️🤝🚚🟢❗⚠️]/u.test(
    text.trim()
  );
}

export function buildRichHtmlFromStructured(input: {
  shortProductTitle: string;
  description: string;
  highlights: string[];
  howToUse: string;
  rich: ProductRichDescription;
  hotlineDisplay: string;
  hotlineHref: string;
  supportEmail: string;
}): string {
  const {
    shortProductTitle,
    description,
    highlights,
    howToUse,
    rich,
    hotlineDisplay,
    hotlineHref,
    supportEmail,
  } = input;

  const chunks: string[] = [];

  const descImgs = Array.from(
    new Set(
      [
        ...(Array.isArray(rich.descriptionImages) ? rich.descriptionImages : []),
        rich.descriptionImage || "",
      ]
        .map((u) => u.trim())
        .filter(Boolean)
    )
  );

  if (descImgs.length > 0) {
    if (rich.descriptionImageTitle?.trim()) {
      chunks.push(
        `<h3><strong>${escapeHtml(rich.descriptionImageTitle.trim())}</strong></h3>`
      );
    }
    for (let idx = 0; idx < descImgs.length; idx += 1) {
      const imgUrl = descImgs[idx];
      const baseAlt = rich.descriptionImageTitle?.replace(/[:\-]+$/g, "").trim()
        ? `${shortProductTitle} — ${rich.descriptionImageTitle.replace(/[:\-]+$/g, "").trim()} (${idx + 1})`
        : `${shortProductTitle} — বিস্তারিত ছবি ${idx + 1}`;
      chunks.push(
        `<img class="max-w-full h-auto rounded-md my-2" src="${escapeHtml(imgUrl)}" alt="${escapeHtml(baseAlt)}" loading="lazy" decoding="async" />`
      );
    }
  }

  if (description.trim()) {
    const cleanDesc = description.trim();
    if (cleanDesc.toLowerCase().startsWith(shortProductTitle.toLowerCase())) {
      chunks.push(`<p>${escapeHtml(cleanDesc)}</p>`);
    } else {
      chunks.push(
        `<p><strong>${escapeHtml(shortProductTitle)}</strong> — ${escapeHtml(cleanDesc)}</p>`
      );
    }
  }

  if (rich.ingredients && rich.ingredients.length > 0) {
    chunks.push(
      `<h3><strong>${escapeHtml(rich.ingredientsTitle || "🌿 মূল উপাদানসমূহ ও তাদের গুণাগুণ:")}</strong></h3>`
    );
    chunks.push(
      `<table><thead><tr><th>উপাদান</th><th>উপকারিতা</th></tr></thead><tbody>${rich.ingredients
        .map(
          (row) =>
            `<tr><td><strong>${escapeHtml(row.name)}</strong></td><td>${escapeHtml(row.benefit)}</td></tr>`
        )
        .join("")}</tbody></table>`
    );
  }

  if (highlights.length > 0) {
    chunks.push("<hr />");
    chunks.push(
      `<h3><strong>${escapeHtml(rich.highlightsTitle || `✅ কেন ${shortProductTitle} আলাদা?`)}</strong></h3>`
    );
    chunks.push(
      `<ul>${highlights
        .map((item) => {
          const formatted = startsWithEmoji(item) ? item : `✅ ${item}`;
          return `<li><p>${escapeHtml(formatted)}</p></li>`;
        })
        .join("")}</ul>`
    );
  }

  if (rich.comparisonRows && rich.comparisonRows.length > 0) {
    chunks.push("<hr />");
    chunks.push(
      `<h3><strong>${escapeHtml(rich.comparisonTitle || `⚖️ সাধারণ পণ্য বনাম ${shortProductTitle}:`)}</strong></h3>`
    );
    chunks.push(
      `<table><thead><tr><th>${escapeHtml(rich.comparisonLeftHeader || "⚠️ সাধারণ মিক্স")}</th><th>${escapeHtml(rich.comparisonRightHeader || `🌿 ${shortProductTitle}`)}</th></tr></thead><tbody>${rich.comparisonRows
        .map(
          (row) =>
            `<tr><td>${escapeHtml(row.left)}</td><td>${escapeHtml(row.right)}</td></tr>`
        )
        .join("")}</tbody></table>`
    );
  }

  const steps = howToUse
    .split(/\n+/)
    .map((s) => s.trim())
    .filter(Boolean);

  if (steps.length > 0 || rich.cautionNote?.trim()) {
    chunks.push("<hr />");
    chunks.push(
      `<h3><strong>${escapeHtml(rich.howToUseTitle || "🧾 সেবন পদ্ধতি:")}</strong></h3>`
    );
    if (steps.length > 0) {
      chunks.push(
        `<ol>${steps.map((s) => `<li><p>${escapeHtml(s)}</p></li>`).join("")}</ol>`
      );
    }
    if (rich.cautionNote?.trim()) {
      chunks.push(
        `<p><strong>❗ সতর্কতা:</strong> <mark>${escapeHtml(rich.cautionNote.trim())}</mark></p>`
      );
    }
  }

  if (rich.benefits && rich.benefits.length > 0) {
    chunks.push("<hr />");
    chunks.push(
      `<h3><strong>${escapeHtml(rich.benefitsTitle || "👩‍⚕️ যেসব ক্ষেত্রে কার্যকর:")}</strong></h3>`
    );
    chunks.push(
      `<ul>${rich.benefits
        .map((item) => {
          const formatted = startsWithEmoji(item) ? item : `✅ ${item}`;
          return `<li><p>${escapeHtml(formatted)}</p></li>`;
        })
        .join("")}</ul>`
    );
  }

  if (rich.trustPoints && rich.trustPoints.length > 0) {
    chunks.push("<hr />");
    chunks.push(
      `<h3><strong>${escapeHtml(rich.trustTitle || "🤝 বিশ্বাসযোগ্যতা ও গ্রাহক প্রতিক্রিয়া:")}</strong></h3>`
    );
    chunks.push(
      `<ul>${rich.trustPoints
        .map((item) => {
          const formatted = startsWithEmoji(item) ? item : `🔹 ${item}`;
          return `<li><p>${escapeHtml(formatted)}</p></li>`;
        })
        .join("")}</ul>`
    );
  }

  chunks.push("<hr />");
  chunks.push(
    `<h3><strong>${escapeHtml(rich.deliverySupportTitle || "🚚 Delivery & Support:")}</strong></h3>`
  );
  chunks.push(
    `<ul>${(rich.deliverySupportPoints ?? [])
      .map((item) => `<li><p>${escapeHtml(item)}</p></li>`)
      .join("")}<li><p>📞 হেল্পলাইন: <a href="${escapeHtml(hotlineHref)}">${escapeHtml(hotlineDisplay)}</a></p></li><li><p>📧 Email: <a href="mailto:${escapeHtml(supportEmail)}">${escapeHtml(supportEmail)}</a></p></li></ul>`
  );

  if (rich.slogan?.trim()) {
    chunks.push("<hr />");
    chunks.push(
      `<h3><strong>${escapeHtml(rich.sloganTitle || "🟢 স্লোগান:")}</strong></h3>`
    );
    chunks.push(
      `<p><strong>"${escapeHtml(rich.slogan.trim())}"</strong></p>`
    );
  }

  return chunks.join("\n");
}
