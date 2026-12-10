export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

export function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

export function formatDate(value: string | Date, locale = "en"): string {
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(date);
}

export function safeNextPath(value: string | null | undefined, fallback = "/dashboard"): string {
  if (!value) return fallback;
  // Must be a rooted, single-slash path: "//host" and "/\host" are both read as
  // protocol-relative by browsers, so either one is an open redirect.
  if (!value.startsWith("/") || value.startsWith("//")) return fallback;

  // Browsers strip tabs/newlines and treat a backslash like a slash, so "/\evil"
  // collapses to "//evil". Reject those plus any other control characters or
  // whitespace, which can hide the real target from a naive check.
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001f\u007f\\\s]/.test(value)) return fallback;

  return value;
}

export function pluralise(count: number, singular: string, plural = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : plural}`;
}
