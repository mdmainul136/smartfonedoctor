import type { Metadata } from "next";

const BRAND_RE = /smart\s*fone\s*doctor/i;
const TRAILING_BRAND_RE = /\s*[|·\-–—]\s*smart\s*fone\s*doctor\s*$/i;

/**
 * Root layout applies a "%s | <siteName>" title template (configured in Admin > SEO).
 * - Prevents duplicate trailing brand names ("SmartFoneDoctor · SmartFoneDoctor").
 * - If a title exceeds 60 chars with the trailing "| SmartFoneDoctor" suffix, strips the suffix.
 * - If appending "| SmartFoneDoctor" would push a title past 60 chars, marks `absolute` to skip the suffix.
 */
export function brandTitle(title: string | null | undefined): Metadata["title"] {
  if (!title) return undefined;
  let cleaned = title
    .replace(/(\s*[|·\-–—]\s*smart\s*fone\s*doctor){2,}$/i, " · SmartFoneDoctor")
    .trim();

  if (cleaned.length > 60 && TRAILING_BRAND_RE.test(cleaned)) {
    const withoutSuffix = cleaned.replace(TRAILING_BRAND_RE, "").trim();
    if (withoutSuffix.length >= 15) {
      cleaned = withoutSuffix;
      return { absolute: cleaned };
    }
  }

  if (BRAND_RE.test(cleaned)) {
    return { absolute: cleaned };
  }

  if (cleaned.length + " | SmartFoneDoctor".length > 60) {
    return { absolute: cleaned };
  }

  return cleaned;
}
