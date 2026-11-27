/**
 * Plain-text sanitizer for user-submitted strings (Q&A, scam reports, intake forms).
 * Strips HTML tags and control characters while preserving readable punctuation.
 */
export function sanitizeText(input: string, maxLength = 2000): string {
  return input
    .replace(/<[^>]*>/g, '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLength);
}

/**
 * Validates that an external URL uses http: or https: (blocks javascript:, data:, etc.).
 */
export function isSafeHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function getSafeHref(url: string): string {
  return isSafeHttpUrl(url) ? url.trim() : '#';
}
