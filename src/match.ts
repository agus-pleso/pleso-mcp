/**
 * Matching: turn short concern terms ("anxiety", "burnout", "issue.personal.sleep")
 * into Pleso taxonomy codes, then rank therapists by how strongly they work with
 * those concerns. Pure functions — no I/O — so they are unit-tested directly.
 */
import type { FacetOption, RegionCatalog, Therapist, TherapyType } from './catalog.js';

import { MINOR_PATTERNS, RISK_PATTERNS, SUPERSEDES, SYNONYMS } from './synonyms.js';

export { SYNONYMS };

const STOPWORDS = new Set([
  'and', 'the', 'with', 'for', 'incl', 'including', 'issues', 'problems', 'disorders', 'people', 'their', 'from', 'about', 'related',
]);

export function normalize(s: string): string {
  return s
    .toLowerCase()
    .replace(/[’`ʼ]/g, "'")
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/ł/g, 'l')
    .replace(/[^\p{L}\p{N}+\s'-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function containsPhrase(haystack: string, phrase: string): boolean {
  if (!phrase) return false;
  const esc = phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(^|[^\\p{L}\\p{N}])${esc}([^\\p{L}\\p{N}]|$)`, 'u').test(haystack);
}

const stem = (w: string) => w.slice(0, 5);

const SYN_CACHE = new Map<string, string[]>();
/** Normalised synonym phrases for a code suffix. */
function synonymsOf(suffix: string): string[] {
  let v = SYN_CACHE.get(suffix);
  if (!v) {
    v = (SYNONYMS[suffix] ?? []).map(normalize).filter(Boolean);
    SYN_CACHE.set(suffix, v);
  }
  return v;
}

export interface ResolvedTerm {
  term: string;
  code: string;
  label: string;
  local_label?: string;
}

/**
 * Resolve user/LLM-supplied terms to facet codes. Accepts, in this order:
 *  1. an exact code, slug or label (English or the region's language);
 *  2. an exact synonym ("burnout", "вигорання", "żałoba", "doliu");
 *  3. a synonym or label contained in the term ("my breakup", "anxiety and insomnia");
 *  4. the term contained in a label ("insomnia" in "Sleep Problems and Insomnia");
 *  5. shared word stems, as a last resort ("depressive", "phobic").
 * A later step runs only when the earlier ones found nothing, so a precise match
 * is never diluted by a looser one.
 */
export function resolveTerms(
  terms: string[],
  options: FacetOption[],
  maxPerTerm = 3,
): { resolved: ResolvedTerm[]; unmatched: string[] } {
  const resolved: ResolvedTerm[] = [];
  const unmatched: string[] = [];
  const seen = new Set<string>();
  const push = (term: string, o: FacetOption) => {
    if (seen.has(o.code)) return;
    seen.add(o.code);
    resolved.push({ term, code: o.code, label: o.label, ...(o.local_label ? { local_label: o.local_label } : {}) });
  };
  const labelsOf = (o: FacetOption) => [o.label, ...(o.local_label ? [o.local_label] : [])];
  const suffixOf = (o: FacetOption) => o.code.split('.').pop()!;

  for (const rawTerm of terms) {
    const term = rawTerm.trim();
    if (!term) continue;
    const n = normalize(term);
    if (!n) {
      unmatched.push(term);
      continue;
    }
    // 1. exact code / slug / suffix / label
    const exact = options.find(
      (o) =>
        o.code.toLowerCase() === term.toLowerCase() ||
        normalize(o.slug) === n ||
        normalize(o.slug.replace(/-/g, ' ')) === n ||
        normalize(suffixOf(o).replace(/_/g, ' ')) === n ||
        labelsOf(o).some((l) => normalize(l) === n),
    );
    if (exact) {
      push(term, exact);
      continue;
    }
    // 2. exact synonym
    const exactSyn = options.filter((o) => synonymsOf(suffixOf(o)).includes(n));
    if (exactSyn.length) {
      specific(exactSyn).slice(0, maxPerTerm).forEach((o) => push(term, o));
      continue;
    }
    // 3. a synonym or label phrase contained in the term
    let hits: { o: FacetOption; weight: number; phrase?: string }[] = [];
    for (const o of options) {
      const phrases = [
        ...synonymsOf(suffixOf(o)),
        ...labelsOf(o).map((l) => normalize(l.replace(/\(.*?\)/g, ''))),
        normalize(suffixOf(o).replace(/_/g, ' ')),
      ];
      let best = '';
      for (const p of phrases) {
        if (p.length >= 3 && p.length > best.length && containsPhrase(n, p)) best = p;
      }
      if (best) hits.push({ o, weight: best.length, phrase: best });
    }
    // "gaming addiction" is one topic: drop a hit whose phrase is only a part of another hit's longer phrase.
    hits = hits.filter(
      (h) => !hits.some((other) => other !== h && other.phrase !== h.phrase && containsPhrase(other.phrase!, h.phrase!)),
    );
    const keep = new Set(specific(hits.map((h) => h.o)));
    hits = hits.filter((h) => keep.has(h.o));
    // 4. the term is a sub-phrase of a label
    if (!hits.length && n.length >= 4) {
      for (const o of options) {
        if (labelsOf(o).some((l) => containsPhrase(normalize(l), n))) hits.push({ o, weight: n.length });
      }
    }
    if (hits.length) {
      hits.sort((a, b) => b.weight - a.weight);
      hits.slice(0, maxPerTerm).forEach((h) => push(term, h.o));
      continue;
    }
    // 5. stem overlap with label words
    const termStems = new Set(
      n.split(' ').filter((w) => w.length >= 5 && !STOPWORDS.has(w)).map(stem),
    );
    const stemHits = options.filter((o) =>
      labelsOf(o).some((l) =>
        normalize(l)
          .split(' ')
          .some((w) => w.length >= 5 && !STOPWORDS.has(w) && termStems.has(stem(w))),
      ),
    );
    if (stemHits.length) stemHits.slice(0, maxPerTerm).forEach((o) => push(term, o));
    else unmatched.push(term);
  }
  return { resolved, unmatched };
}

/** Drop broader codes when a more specific one matched the same term (see SUPERSEDES). */
function specific(options: FacetOption[]): FacetOption[] {
  const suffixes = new Set(options.map((o) => o.code.split('.').pop()!));
  const dropped = new Set<string>();
  for (const s of suffixes) for (const broader of SUPERSEDES[s] ?? []) dropped.add(broader);
  const kept = options.filter((o) => !dropped.has(o.code.split('.').pop()!));
  return kept.length ? kept : options;
}

/** Terms that suggest the person may be at risk (suicide, self-harm, "crisis" on its own). */
export function isRiskTerm(term: string): boolean {
  const n = normalize(term);
  return RISK_PATTERNS.some((re) => re.test(n));
}

/** Terms that say the client is a child or teenager. */
export function isMinorTerm(term: string): boolean {
  const n = normalize(term);
  return MINOR_PATTERNS.some((re) => re.test(n));
}

export function resolveLanguage(term: string, catalog: RegionCatalog): string | null {
  const n = normalize(term);
  const codes = new Set(catalog.therapists.flatMap((t) => t.languages));
  for (const code of codes) {
    const suffix = code.split('.').pop()!;
    const label = catalog.labels[code] ?? suffix;
    if (n === suffix || n === normalize(label) || (n.length >= 2 && suffix.startsWith(n))) return code;
  }
  const iso: Record<string, string> = {
    en: 'english', uk: 'ukrainian', ua: 'ukrainian', pl: 'polish', ro: 'romanian', ru: 'russian', de: 'german',
    es: 'spanish', fr: 'french', pt: 'portuguese', ar: 'arabic', tr: 'turkish', hi: 'hindi',
  };
  const mapped = iso[n];
  return mapped && codes.has(`language.${mapped}`) ? `language.${mapped}` : null;
}

export type AgeRange = '30-' | '30-40' | '40+';

export function ageRangeOf(t: Therapist, now = new Date()): AgeRange | null {
  if (!t.birthYear) return null;
  const age = now.getFullYear() - t.birthYear;
  return age < 30 ? '30-' : age <= 40 ? '30-40' : '40+';
}

export interface SearchCriteria {
  therapyType: TherapyType;
  concerns: string[]; // resolved codes
  methods: string[]; // resolved codes
  clientGroups: string[]; // resolved codes
  gender?: 'male' | 'female';
  ageRange?: AgeRange;
  language?: string; // language.* code
  /** Share (0–1) of the requested terms that could not be recognised; lowers every score. */
  unrecognisedShare?: number;
}

export interface RankedTherapist {
  therapist: Therapist;
  /** 0–100, or null when nothing was asked for that can be scored (filters only). */
  score: number | null;
  /** `full`: meets pleso.me's own catalog rules for everything asked. `partial`: works with only some of the concerns. */
  fit: 'full' | 'partial';
  concernLevels: { code: string; level: number }[];
  matchedMethods: string[];
  matchedGroups: string[];
}

/**
 * The thresholds pleso.me's own catalog filter uses (core_api `SKILL_THRESHOLDS`):
 * level 1 means "does not work with this". A therapist counts for a concern from
 * level 3, and for a method or client group from level 2.
 */
export const CONCERN_MIN = 3;
export const METHOD_MIN = 2;
export const GROUP_MIN = 2;

/** How much each published concern level is worth. Pleso ranks a level-5 therapist far above a 3 or 4. */
const CONCERN_WEIGHT: Record<number, number> = { 5: 1, 4: 0.8, 3: 0.6, 2: 0.2, 1: 0, 0: 0 };
/** Method / client-group level → multiplier (3 = main, 2 = also uses, below = does not). */
// Our own choice (pleso.me's method weights are not public): "also uses" counts clearly less than "main method",
// but a therapist's fit on the concern still weighs more than how central the method is.
const SKILL_FACTOR = (level: number) => (level >= 3 ? 1 : level >= 2 ? 0.82 : 0.7);
const UNRECOGNISED_PENALTY = 0.3;

/**
 * Rank therapists the way pleso.me's catalog filters them.
 * Hard filters: therapy type, gender, age range, language.
 * Full match: every concern at level 3+, every client group at level 2+, and at
 * least one of the preferred methods at level 2+ (several concerns/groups are AND,
 * several methods are OR — same as the site).
 * Partial match: works with at least one of the concerns. Anyone else is left out.
 */
export function rankTherapists(therapists: Therapist[], c: SearchCriteria, now = new Date()): RankedTherapist[] {
  const pool = therapists.filter(
    (t) =>
      t.therapyTypes.includes(c.therapyType) &&
      (!c.gender || t.gender === c.gender) &&
      (!c.ageRange || ageRangeOf(t, now) === c.ageRange) &&
      (!c.language || t.languages.includes(c.language)),
  );
  const coverage = 1 - UNRECOGNISED_PENALTY * Math.min(1, Math.max(0, c.unrecognisedShare ?? 0));
  const nothingToScore = !c.concerns.length && !c.methods.length && !c.clientGroups.length;
  const ranked: (RankedTherapist & { index: number })[] = [];
  pool.forEach((t, index) => {
    const level = (code: string) => t.scores[code] ?? 0;
    const concernLevels = c.concerns.map((code) => ({ code, level: level(code) }));
    const matchedMethods = c.methods.filter((m) => level(m) >= METHOD_MIN);
    const matchedGroups = c.clientGroups.filter((g) => level(g) >= GROUP_MIN);
    const concernsOk = concernLevels.every((x) => x.level >= CONCERN_MIN);
    const methodsOk = !c.methods.length || matchedMethods.length > 0;
    const groupsOk = matchedGroups.length === c.clientGroups.length;
    const full = concernsOk && methodsOk && groupsOk;
    if (!full && !concernLevels.some((x) => x.level >= CONCERN_MIN)) return; // nothing in common

    let score: number | null = null;
    if (!nothingToScore) {
      const concernScore = concernLevels.length
        ? concernLevels.reduce((s, x) => s + (CONCERN_WEIGHT[Math.min(5, Math.max(0, Math.round(x.level)))] ?? 0), 0) / concernLevels.length
        : 1;
      const methodFactor = c.methods.length ? SKILL_FACTOR(Math.max(...c.methods.map(level))) : 1;
      const groupFactor = c.clientGroups.length
        ? c.clientGroups.reduce((s, g) => s + SKILL_FACTOR(level(g)), 0) / c.clientGroups.length
        : 1;
      score = Math.round(Math.min(1, concernScore * methodFactor * groupFactor * coverage) * 100);
    }
    ranked.push({ therapist: t, score, fit: full ? 'full' : 'partial', concernLevels, matchedMethods, matchedGroups, index });
  });
  ranked.sort(
    (a, b) =>
      (a.fit === b.fit ? 0 : a.fit === 'full' ? -1 : 1) ||
      (b.score ?? 0) - (a.score ?? 0) ||
      (b.therapist.experienceYears ?? 0) - (a.therapist.experienceYears ?? 0) ||
      a.index - b.index,
  );
  return ranked.map(({ index: _i, ...r }) => r);
}

/** Words for a published concern level, following how pleso.me labels them on a profile. */
export function levelWord(level: number): string {
  if (level >= 5) return 'main expertise';
  if (level >= 4) return 'strong experience';
  if (level >= 3) return 'works with this';
  if (level >= 2) return 'limited experience';
  if (level >= 1) return 'does not work with this';
  return 'not listed';
}
