/** Only a same-origin path is accepted, so `?next=` can't turn /login into an open redirect. */

/** Control characters and backslash — see the check below. */
const UNSAFE_CHARS = /[\u0000-\u001f\u007f\\]/;

export function safeNextPath(value: unknown, fallback: string): string {
  if (typeof value !== "string" || value === "") return fallback;

  // Rejects every scheme, "javascript:" included.
  if (!value.startsWith("/")) return fallback;

  // "//evil.example" is protocol-relative — it leaves our origin despite the leading slash.
  if (value.startsWith("//")) return fallback;

  // A backslash or control char can be re-interpreted by the browser, or split a header.
  if (UNSAFE_CHARS.test(value)) return fallback;

  return value;
}
