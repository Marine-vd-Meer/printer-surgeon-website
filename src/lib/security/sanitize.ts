/**
 * Security utilities for escaping HTML and preventing email header injection.
 */

const HTML_ESCAPE_MAP: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

/**
 * Strips CR, LF, null bytes, and control characters from single-line header values
 * such as email Subject, From display names, or Reply-To addresses.
 */
export function stripHeaderInjection(input: string): string {
  return input
    .replace(/[\r\n\0\u0000-\u001F\u007F]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Escapes untrusted text before inserting into HTML email templates.
 */
export function escapeHtml(input: string): string {
  return input.replace(/[&<>"']/g, (char) => HTML_ESCAPE_MAP[char] ?? char);
}

/**
 * Escapes HTML and preserves line breaks safely for multi-line messages.
 */
export function formatMultilineHtml(input: string): string {
  return escapeHtml(input).replace(/\r\n|\r|\n/g, '<br />');
}

/**
 * Formats a Date into South African Standard Time (SAST / Africa/Johannesburg).
 */
export function formatSastTimestamp(date: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-ZA', {
    timeZone: 'Africa/Johannesburg',
    dateStyle: 'medium',
    timeStyle: 'medium',
  }).format(date);
}
