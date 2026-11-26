/**
 * qmd's lex-query -> FTS5 MATCH translation, ported from @tobilu/qmd 2.8.3
 * (dist/store.js: buildFTS5Query, sanitizeFTS5Term, sanitizeFTS5Phrase, normalizeCjkForFTS;
 * not exported by the package). Keep in sync with the version pinned in harness/toolkit/package.json:
 * `search` uses it to find the lines of a hit document that match the same query.
 *
 * Syntax: terms ANDed and prefix-matched ("t"*), "exact phrase", -negation (needs a positive
 * term), hyphenated words as phrases, dotted versions split into ANDed parts, CJK as phrases.
 */
const CJK_CHAR = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u;
const CJK_RUN = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]+/gu;

/** Space out CJK characters; qmd applies this to indexed text and to queries. */
export const normalizeCjk = (text: string) => text.replace(CJK_RUN, (run) => ` ${Array.from(run).join(" ")} `);
export const containsCjk = (text: string) => CJK_CHAR.test(text);

const term = (t: string) => t.replace(/[^\p{L}\p{N}'_]/gu, "").toLowerCase();
const hyphenated = (t: string) => /^[\p{L}\p{N}][\p{L}\p{N}'-]*-[\p{L}\p{N}][\p{L}\p{N}'-]*$/u.test(t);
const dotted = (t: string) => {
  const parts = t.split(".");
  return parts.length >= 2 && parts.every((p) => p.length > 0 && /^[\p{L}\p{N}_]+$/u.test(p));
};
const phrase = (p: string) =>
  normalizeCjk(p)
    .split(/\s+/)
    .flatMap((t) => (dotted(t) ? t.split(".").map(term).filter(Boolean) : term(t) ? [term(t)] : []))
    .join(" ");

/** FTS5 MATCH expression for a qmd lex query; null if it has no positive part. */
export function buildFTS5Query(query: string): string | null {
  const positive: string[] = [];
  const negative: string[] = [];
  const s = query.trim();
  let i = 0;
  while (i < s.length) {
    while (i < s.length && /\s/.test(s[i])) i++;
    if (i >= s.length) break;
    const negated = s[i] === "-";
    if (negated) i++;
    const push = (x: string) => (negated ? negative : positive).push(x);
    if (s[i] === '"') {
      const start = ++i;
      while (i < s.length && s[i] !== '"') i++;
      const p = phrase(s.slice(start, i).trim());
      i++;
      if (p) push(`"${p}"`);
    } else {
      const start = i;
      while (i < s.length && !/[\s"]/.test(s[i])) i++;
      const t = s.slice(start, i);
      if (hyphenated(t)) {
        const p = t.split("-").map(term).filter(Boolean).join(" ");
        if (p) push(`"${p}"`);
      } else if (dotted(t)) {
        const parts = t.split(".").map(term).filter(Boolean).map((p) => `"${p}"*`);
        if (parts.length) negated ? negative.push(`(${parts.join(" AND ")})`) : positive.push(...parts);
      } else if (containsCjk(t)) {
        const p = phrase(t);
        if (p) push(`"${p}"`);
      } else if (term(t)) {
        push(`"${term(t)}"*`);
      }
    }
  }
  if (!positive.length) return null;
  return negative.reduce((r, n) => `${r} NOT ${n}`, positive.join(" AND "));
}
