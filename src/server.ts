import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import { z } from 'zod';
import {
  REGIONS,
  REGION_INFO,
  type CatalogSource,
  type Region,
  type RegionCatalog,
  type Therapist,
  type TherapyType,
  catalogUrl,
  profileUrl,
  quizUrl,
} from './catalog.js';
import { DISCLAIMER, GENERIC_EMERGENCY, SAFETY_NOTE, crisisResources } from './crisis.js';
import {
  CONCERN_MIN,
  type RankedTherapist,
  ageRangeOf,
  isMinorTerm,
  isRiskTerm,
  levelWord,
  rankTherapists,
  resolveLanguage,
  resolveTerms,
} from './match.js';
import { REGION_MARKET, regionNow } from './feed.js';
import { type Availability, type SlotSource, availabilityFactor } from './slots.js';

export const SERVER_NAME = 'pleso-therapist-finder';
export const SERVER_VERSION = '0.2.0';

const INSTRUCTIONS = `Pleso (https://pleso.me) is an online therapy platform with vetted therapists offering 50-minute video sessions in English, Ukrainian, Polish and Romanian.

Tools:
- search_therapists: therapists who work with up to 5 concerns (plain words in English, Ukrainian, Polish or Romanian, like "anxiety", "вигорання", "żałoba", or codes from list_concerns), ranked the way pleso.me ranks them, with optional filters and next availability.
- list_concerns: the concerns, therapy methods and client groups available in a region.
- get_therapist_profile: full public profile of one therapist.
- get_pleso_info: prices, how sessions work, regions and booking links.
- get_crisis_resources: emergency and crisis-line contacts by country.

Reading results: a therapist is only returned for a concern they say they work with. "match": "full" means they cover everything asked; "partial" means only some of it (see "not_covered"). If "unrecognised_terms" is not empty, call list_concerns and search again with the closest codes instead of presenting the results as a match for those words. Prices are the same for every therapist in a region.

Regions: "en" (English, worldwide, prices in GBP), "ua" (Ukrainian, UAH), "pl" (Polish, PLN), "ro" (Romanian, also for Moldova, RON). Pick the region from the language the person wants therapy in, not from where they live. Russian speakers: use "ua" with language "Russian" (most Ukrainian-region therapists also work in Russian). Other languages (German, Spanish, Hindi…): there is no region for them; search "en" with the language filter, a few therapists speak them. Couple therapy exists only in "ua" and "pl".

Who it is for: adults aged 18 and over. The directory has no child or teen therapists to filter by; for someone under 18, say so and suggest local child and adolescent services (Pleso's Terms describe a parent/guardian process).

Safety: ${SAFETY_NOTE}

Booking happens on pleso.me through the returned profile_url; these tools never book or collect personal data.`;

const READ_ONLY = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false } as const;

const regionSchema = z
  .enum(REGIONS)
  .default('en')
  .describe('Pleso region = therapy language: en (English, worldwide), ua (Ukrainian), pl (Polish), ro (Romanian).');
const therapyTypeSchema = z
  .enum(['individual', 'couple'])
  .default('individual')
  .describe('individual therapy, or couple therapy (couple available in ua and pl).');

function ok(structured: Record<string, unknown>): CallToolResult {
  return {
    content: [{ type: 'text', text: JSON.stringify(structured, null, 2) }],
    structuredContent: structured,
  };
}

function fail(message: string): CallToolResult {
  return { isError: true, content: [{ type: 'text', text: message }] };
}

function snippet(text: string, max = 360): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max);
  return `${cut.slice(0, Math.max(cut.lastIndexOf('. ') + 1, cut.lastIndexOf(' ')))}…`;
}

function mainBio(t: Therapist): string {
  return (t.descriptions.find((d) => d.description)?.description ?? '').trim();
}

/** Names of the therapist's skills under `prefix` at exactly/at least a level, limited to what the region's catalog offers. */
function namesAt(t: Therapist, cat: RegionCatalog, allowed: Set<string>, test: (level: number) => boolean, limit = 100): string[] {
  return Object.entries(t.scores)
    .filter(([code, level]) => allowed.has(code) && test(level))
    .sort((a, b) => b[1] - a[1] || (cat.labels[a[0]] ?? a[0]).localeCompare(cat.labels[b[0]] ?? b[0]))
    .slice(0, limit)
    .map(([code]) => cat.labels[code] ?? code);
}

const codesOf = (options: { code: string }[] | undefined) => new Set((options ?? []).map((o) => o.code));

/** What pleso.me publishes about prices: one price per region and session type, never per therapist. */
function priceOf(cat: RegionCatalog, type: TherapyType) {
  const price = cat.prices[type] ?? null;
  const note = cat.priceNotes?.[type] ?? null;
  return {
    price,
    price_note: note,
    price_explained: price
      ? `Same price for every therapist in this region.${note ? ' The "from" price is the per-session price when buying a bundle of sessions; one single session costs more (see price_note, as published on pleso.me).' : ''} The exact price is shown at checkout.`
      : null,
  };
}

function describeAvailability(a: Availability | undefined) {
  if (!a) return null;
  return {
    next_open_day: a.next_open_day,
    open_slots_next_7_days: a.open_slots_next_7_days,
    open_slots_next_30_days: a.open_slots_next_30_days,
    summary:
      a.next_open_day === null
        ? 'No open slots in the next month.'
        : a.days_until_next_slot === 0
          ? 'Has an open slot today.'
          : a.days_until_next_slot === 1
            ? 'Next open slot tomorrow.'
            : `Next open slot on ${a.next_open_day}.`,
  };
}

const ADULTS_ONLY_NOTE =
  'Pleso is a service for adults aged 18 and over, and its therapists are not listed by experience with children or teenagers. For someone under 18, say this plainly and suggest local child and adolescent services; Pleso\'s Terms describe a parent/guardian process for minors.';

const RISK_NOTE =
  'SAFETY FIRST: the request mentions suicide, self-harm or a crisis. Before showing therapists, give the emergency number and crisis lines (get_crisis_resources with the person\'s country) and check that they are safe. Pleso is not an emergency service; the earliest session is usually the next day.';

const AVAILABILITY_NOTE =
  'Availability is a snapshot from the last few minutes. The exact times are chosen on the profile page, which shows them in the person\'s own time zone.';

function languagesOf(t: Therapist, cat: RegionCatalog) {
  return t.languages.map((code) => cat.labels[code] ?? code.split('.').pop()!);
}

function facetsFor(cat: RegionCatalog, type: TherapyType) {
  const f = cat.facets[type];
  if (!f) {
    const available = Object.keys(cat.facets).join(', ');
    throw new UserError(`${type} therapy is not offered in region "${cat.region}". Available: ${available}.`);
  }
  return f;
}

class UserError extends Error {}

export interface ServerOptions {
  /** Open-slot lookup; without it results simply carry no availability. */
  slots?: SlotSource;
  /** `utm_source` for links to pleso.me (which assistant is calling). */
  utmSource?: string;
}

async function withCatalog<T>(
  source: CatalogSource,
  region: Region,
  fn: (cat: RegionCatalog) => T | Promise<T>,
): Promise<CallToolResult> {
  try {
    const cat = await source.getCatalog(region);
    return ok((await fn(cat)) as Record<string, unknown>);
  } catch (err) {
    if (err instanceof UserError) return fail(err.message);
    // Never log request arguments (privacy notice promises search filters are not logged).
    console.error('[pleso-mcp] catalog error:', (err as Error).message);
    return fail(
      `The Pleso therapist catalog is temporarily unavailable. The person can browse therapists directly at ${catalogUrl(region)} or take the matching quiz at ${quizUrl(region)}.`,
    );
  }
}

export function createServer(source: CatalogSource, options: ServerOptions = {}): McpServer {
  const { slots, utmSource } = options;
  const link = {
    profile: (region: Region, id: string) => profileUrl(region, id, utmSource),
    catalog: (region: Region) => catalogUrl(region, utmSource),
    quiz: (region: Region) => quizUrl(region, utmSource),
  };
  const server = new McpServer(
    { name: SERVER_NAME, title: 'Pleso Therapy', version: SERVER_VERSION, websiteUrl: 'https://pleso.me' },
    { instructions: INSTRUCTIONS },
  );

  // ---------------------------------------------------------------- search
  server.registerTool(
    'search_therapists',
    {
      title: 'Find a Pleso therapist',
      description:
        'Find Pleso therapists who work with the given concerns, using the same rules as the pleso.me catalog: a therapist is included only if they say they work with the concern, therapists whose main expertise it is come first, and therapists with no free slots go last. ' +
        'Concerns can be short plain-language terms in English, Ukrainian, Polish or Romanian (e.g. "anxiety", "burnout", "grief", "panic attacks", "breakup") or codes from list_concerns. ' +
        'Returns up to 10 therapists with match score, matching specialties, methods, languages, next availability, a short bio and a profile/booking link on pleso.me, plus how many therapists match in total.',
      inputSchema: {
        region: regionSchema,
        concerns: z
          .array(z.string().min(2).max(60))
          .max(5)
          .default([])
          .describe('Up to 5 short concern terms or codes. Do not pass personal narratives or identifying details.'),
        therapy_type: therapyTypeSchema,
        methods: z
          .array(z.string().min(2).max(60))
          .max(3)
          .optional()
          .describe('Preferred therapy methods, e.g. "CBT", "EMDR", "Gestalt", "psychoanalysis". Only therapists who use at least one of them count as a full match.'),
        client_groups: z
          .array(z.string().min(2).max(60))
          .max(3)
          .optional()
          .describe('Relevant client groups, e.g. "LGBTQ+", "veterans", "expats", "students", "new parents". Only therapists experienced with all of them count as a full match.'),
        therapist_gender: z.enum(['male', 'female']).optional().describe('Only if the person states a preference.'),
        therapist_age: z.enum(['30-', '30-40', '40+']).optional().describe('Therapist age range preference.'),
        language: z.string().max(30).optional().describe('Language the therapist must speak, e.g. "English", "Ukrainian", "Russian".'),
        limit: z.number().int().min(1).max(10).default(5).describe('How many therapists to return (1–10, default 5).'),
        sort: z
          .enum(['best_match', 'soonest_available'])
          .default('best_match')
          .describe('best_match (default): strongest fit first. soonest_available: among the matches, whoever has the earliest free slot first; use when the person asks who is free soonest.'),
      },
      annotations: { title: 'Find a Pleso therapist', ...READ_ONLY },
    },
    async (args) =>
      withCatalog(source, args.region, async (cat) => {
        const facets = facetsFor(cat, args.therapy_type);
        const notes: string[] = [];
        const allTerms = [...args.concerns, ...(args.methods ?? []), ...(args.client_groups ?? [])];
        // Risk words are not a search topic: they trigger the safety note and, where Pleso
        // publishes it, narrow the list to therapists who say they work with suicidal clients.
        const riskTerms = args.concerns.filter(isRiskTerm);
        const minorTerms = allTerms.filter(isMinorTerm);
        const concernTerms = args.concerns.filter((t) => !riskTerms.includes(t) && !isMinorTerm(t));
        const groupTerms = (args.client_groups ?? []).filter((t) => !isMinorTerm(t));
        if (riskTerms.length) notes.push(RISK_NOTE);
        if (minorTerms.length) notes.push(ADULTS_ONLY_NOTE);
        const concerns = resolveTerms(concernTerms, facets.concerns);
        // Couple therapy has its own short list of topics. A term that is not on it ("anxiety")
        // is looked up among the individual topics, and couple therapists are ranked by that.
        if (args.therapy_type === 'couple' && concerns.unmatched.length && cat.facets.individual) {
          const extra = resolveTerms(concerns.unmatched, cat.facets.individual.concerns);
          if (extra.resolved.length) {
            concerns.resolved.push(...extra.resolved);
            concerns.unmatched = extra.unmatched;
            notes.push(
              `Not a couple-therapy topic on Pleso, so couple therapists were ranked by their individual-therapy experience with: ${extra.resolved.map((r) => r.label).join(', ')}.`,
            );
          }
        }
        const methods = resolveTerms(args.methods ?? [], facets.methods, 1);
        const groups = resolveTerms(groupTerms, facets.client_groups, 1);
        const riskGroup = facets.client_groups.find((o) => o.code.endsWith('.suicidal_thoughts'));
        if (riskTerms.length && riskGroup && !groups.resolved.some((r) => r.code === riskGroup.code)) {
          groups.resolved.push({ term: riskTerms[0]!, code: riskGroup.code, label: riskGroup.label });
          notes.push('Only therapists who say they work with people with suicidal thoughts count as a full match here.');
        }
        let languageCode: string | undefined;
        if (args.language) {
          languageCode = resolveLanguage(args.language, cat) ?? undefined;
          if (!languageCode) notes.push(`No Pleso therapists in region "${cat.region}" list the language "${args.language}"; language filter ignored.`);
        }
        const unrecognised = [...concerns.unmatched, ...methods.unmatched, ...groups.unmatched];
        const nothingRecognised =
          unrecognised.length > 0 && !concerns.resolved.length && !methods.resolved.length && !groups.resolved.length;

        const hard = { therapyType: args.therapy_type, gender: args.therapist_gender, ageRange: args.therapist_age, language: languageCode };
        let ranked: RankedTherapist[] = [];
        if (!nothingRecognised) {
          ranked = rankTherapists(cat.therapists, {
            ...hard,
            concerns: concerns.resolved.map((r) => r.code),
            methods: methods.resolved.map((r) => r.code),
            clientGroups: groups.resolved.map((r) => r.code),
            unrecognisedShare: concernTerms.length ? concerns.unmatched.length / concernTerms.length : 0,
          });
        }
        // How many therapists use the requested method at all, so "nobody does EMDR here" is said outright.
        let usingMethods: { with_these_filters: number; in_region: number } | null = null;
        if (methods.resolved.length) {
          const codes = methods.resolved.map((r) => r.code);
          const count = (c: typeof hard | { therapyType: TherapyType }) =>
            rankTherapists(cat.therapists, { ...c, concerns: [], clientGroups: [], methods: codes }).length;
          usingMethods = { with_these_filters: count(hard), in_region: count({ therapyType: args.therapy_type }) };
          const names = methods.resolved.map((r) => r.label).join(' or ');
          if (!usingMethods.in_region) notes.push(`No ${args.therapy_type} therapist in region "${cat.region}" lists ${names} as a method they use.`);
          else if (!usingMethods.with_these_filters) {
            notes.push(`No therapist matching the gender, age and language filters uses ${names}; ${usingMethods.in_region} therapist(s) in the region do without those filters.`);
          }
        }
        const full = ranked.filter((r) => r.fit === 'full');
        const partial = ranked.filter((r) => r.fit === 'partial');

        // Availability for the best candidates only (one request), then order like pleso.me:
        // skill first, sooner availability as a nudge, nobody-free-for-3-weeks last.
        const soonest = args.sort === 'soonest_available';
        const candidates = [...full, ...partial].slice(0, soonest ? 80 : Math.max(20, args.limit * 3));
        let availability = new Map<string, Availability>();
        if (slots && candidates.length) {
          availability = await slots.getAvailability(cat.region, args.therapy_type, candidates.map((r) => r.therapist.id));
        }
        const order = candidates
          .map((r, index) => {
            const factor = availabilityFactor(availability.get(r.therapist.id));
            const days = availability.get(r.therapist.id)?.days_until_next_slot;
            return { r, index, bookable: factor > 0, factor, days: days ?? Number.MAX_SAFE_INTEGER };
          })
          // Score first, so the list reads top-down; sooner availability breaks ties.
          .sort(
            (a, b) =>
              (a.r.fit === b.r.fit ? 0 : a.r.fit === 'full' ? -1 : 1) ||
              Number(b.bookable) - Number(a.bookable) ||
              (soonest ? a.days - b.days : 0) ||
              (b.r.score ?? 0) - (a.r.score ?? 0) ||
              b.factor - a.factor ||
              a.index - b.index,
          )
          .map((x) => x.r);
        const shown = order.slice(0, args.limit);

        if (nothingRecognised) {
          notes.push(
            `None of these terms match a concern, method or client group Pleso therapists list: ${unrecognised.join(', ')}. No therapists are returned, so nobody is presented as a match for something they did not say they work with. Call list_concerns for region "${cat.region}" and search again with the closest codes, or offer the matching quiz.`,
          );
        } else {
          if (unrecognised.length) {
            notes.push(
              `Not recognised and not used in the ranking: ${unrecognised.join(', ')}. Scores were lowered because of this. Call list_concerns and search again with the closest codes.`,
            );
          }
          if (!ranked.length) {
            notes.push('No therapists match. Try fewer concerns, or remove the method, client group, gender, age or language filters.');
          } else if (!full.length) {
            notes.push('No therapist covers everything asked. The therapists shown cover part of it (see "not_covered" on each).');
          } else if (shown.some((r) => r.fit === 'partial')) {
            notes.push(`Only ${full.length} therapist(s) cover everything asked; the rest of the list covers part of it (marked "partial").`);
          }
        }
        if (slots && shown.length) notes.push(AVAILABILITY_NOTE);

        const named = ({ code, label, local_label }: { code: string; label: string; local_label?: string }) =>
          local_label ? { code, label, local_label } : { code, label };
        return {
          region: cat.region,
          therapy_type: args.therapy_type,
          interpreted_as: {
            concerns: concerns.resolved.map(named),
            methods: methods.resolved.map(named),
            client_groups: groups.resolved.map(named),
            language: languageCode ? (cat.labels[languageCode] ?? languageCode) : null,
          },
          unrecognised_terms: unrecognised,
          ...(riskTerms.length ? { safety_alert: RISK_NOTE } : {}),
          today: regionNow(new Date(), cat.region).slice(0, 10),
          time_zone: REGION_MARKET[cat.region].timeZone,
          currency: REGION_MARKET[cat.region].currency,
          therapists_using_requested_methods: usingMethods,
          sorted_by: soonest && slots ? 'soonest_available' : 'best_match',
          counts_explained:
            'total_matching_therapists: therapists who work with everything asked ("full" matches). strong_matches: the part of those for whom every concern asked is main expertise or strong experience. partially_matching_therapists: work with only some of it. The list below is cut to "limit"; raise limit (max 10) or add filters to see others.',
          total_matching_therapists: full.length,
          /** Of the full matches: those for whom every concern asked is main expertise or strong experience. */
          strong_matches: concerns.resolved.length ? full.filter((r) => r.concernLevels.every((c) => c.level >= 4)).length : null,
          partially_matching_therapists: partial.length,
          therapists_in_region: cat.therapists.filter((t) => t.therapyTypes.includes(args.therapy_type)).length,
          therapists: shown.map((r) => {
            const t = r.therapist;
            return {
              id: t.id,
              name: t.name,
              match: r.fit,
              match_score: r.score,
              matching_specialties: r.concernLevels
                .filter((c) => c.level >= CONCERN_MIN)
                .map((c) => ({ concern: cat.labels[c.code] ?? c.code, level: levelWord(c.level) })),
              not_covered: r.concernLevels
                .filter((c) => c.level < CONCERN_MIN)
                .map((c) => ({ concern: cat.labels[c.code] ?? c.code, level: levelWord(c.level) })),
              matched_methods: r.matchedMethods.map((c) => ({
                method: cat.labels[c] ?? c,
                level: (t.scores[c] ?? 0) >= 3 ? 'main method' : 'also uses',
              })),
              matched_client_groups: r.matchedGroups.map((c) => cat.labels[c] ?? c),
              main_methods: namesAt(t, cat, codesOf(facets.methods), (l) => l >= 3, 5),
              years_of_experience: t.experienceYears,
              education: t.diplomas.slice(0, 3).map((d) => d.title).filter(Boolean),
              gender: t.gender,
              languages: languagesOf(t, cat),
              therapy_types: t.therapyTypes,
              availability: describeAvailability(availability.get(t.id)),
              bio_excerpt: snippet(mainBio(t)),
              photo_url: t.photoUrl,
              intro_video_url: t.videoUrl,
              profile_url: link.profile(cat.region, t.id),
            };
          }),
          ...priceOf(cat, args.therapy_type),
          browse_all_url: link.catalog(cat.region),
          matching_quiz_url: link.quiz(cat.region),
          notes,
          disclaimer: DISCLAIMER,
          safety: SAFETY_NOTE,
        };
      }),
  );

  // ---------------------------------------------------------------- profile
  server.registerTool(
    'get_therapist_profile',
    {
      title: 'Get a Pleso therapist profile',
      description:
        'Full public profile of one Pleso therapist by id (from search_therapists), laid out like the profile on pleso.me: bio, education, experience, languages, main expertise, what else they work with, what they do not work with, main methods, client groups, next availability, intro video and booking link.',
      inputSchema: {
        therapist_id: z.string().min(8).max(64).describe('Therapist id from search_therapists.'),
        region: regionSchema,
      },
      annotations: { title: 'Get a Pleso therapist profile', ...READ_ONLY },
    },
    async ({ therapist_id, region }) =>
      withCatalog(source, region, async (cat) => {
        const t = cat.therapists.find((x) => x.id === therapist_id.trim().toLowerCase());
        if (!t) throw new UserError(`No therapist with id "${therapist_id}" in region "${region}". Use search_therapists to get valid ids.`);
        // Same sections as the profile on pleso.me: level 5 = main expertise, 4 = also works with,
        // 3 = takes it on, 1 = does not work with. Methods: 3 = main, 2 = also uses.
        const expertise = (type: TherapyType) => {
          const f = cat.facets[type];
          const allowed = codesOf(f?.concerns);
          return {
            main_expertise: namesAt(t, cat, allowed, (l) => l >= 5),
            also_works_with: namesAt(t, cat, allowed, (l) => l === 4),
            can_also_take: namesAt(t, cat, allowed, (l) => l === 3),
            does_not_work_with: namesAt(t, cat, allowed, (l) => l === 1),
            experienced_with_client_groups: namesAt(t, cat, codesOf(f?.client_groups), (l) => l >= 3),
          };
        };
        const methodCodes = codesOf((cat.facets.individual ?? cat.facets.couple)?.methods);
        let availability: Record<string, ReturnType<typeof describeAvailability>> | null = null;
        if (slots) {
          availability = {};
          for (const tt of t.therapyTypes) {
            availability[tt] = describeAvailability((await slots.getAvailability(cat.region, tt, [t.id])).get(t.id));
          }
        }
        return {
          id: t.id,
          name: t.name,
          region: t.region,
          gender: t.gender,
          age_range: ageRangeOf(t),
          years_of_experience: t.experienceYears,
          languages: languagesOf(t, cat),
          therapy_types: t.therapyTypes,
          about: t.descriptions.map((d) => ({ title: d.title || null, text: d.description })),
          education: t.diplomas.map((d) => ({ title: d.title, details: d.description || null })),
          ...(t.therapyTypes.includes('individual') || !t.therapyTypes.length ? expertise('individual') : {}),
          ...(t.therapyTypes.includes('couple') && cat.facets.couple ? { couple_therapy: expertise('couple') } : {}),
          main_methods: namesAt(t, cat, methodCodes, (l) => l >= 3),
          also_uses_methods: namesAt(t, cat, methodCodes, (l) => l === 2),
          availability,
          availability_note: slots ? AVAILABILITY_NOTE : null,
          photo_url: t.photoUrl,
          intro_video_url: t.videoUrl,
          profile_url: link.profile(cat.region, t.id),
          price: t.therapyTypes.map((tt) => ({ therapy_type: tt, ...priceOf(cat, tt) })),
          disclaimer: DISCLAIMER,
        };
      }),
  );

  // ---------------------------------------------------------------- taxonomy
  server.registerTool(
    'list_concerns',
    {
      title: 'List concerns, methods and client groups',
      description:
        'The concerns (issues), therapy methods and client groups Pleso therapists in a region can be searched by, with codes usable in search_therapists.',
      inputSchema: { region: regionSchema, therapy_type: therapyTypeSchema },
      annotations: { title: 'List concerns, methods and client groups', ...READ_ONLY },
    },
    async ({ region, therapy_type }) =>
      withCatalog(source, region, (cat) => {
        const f = facetsFor(cat, therapy_type);
        const strip = (o: { code: string; label: string; local_label?: string }) =>
          o.local_label ? { code: o.code, label: o.label, local_label: o.local_label } : { code: o.code, label: o.label };
        return {
          region,
          therapy_type,
          therapist_count: cat.therapists.filter((t) => t.therapyTypes.includes(therapy_type)).length,
          concerns: f.concerns.map(strip),
          methods: f.methods.map(strip),
          client_groups: f.client_groups.map(strip),
          languages: [...new Set(cat.therapists.flatMap((t) => t.languages))].map((c) => cat.labels[c] ?? c),
        };
      }),
  );

  // ---------------------------------------------------------------- info
  server.registerTool(
    'get_pleso_info',
    {
      title: 'About Pleso: prices, regions and how it works',
      description:
        'How Pleso online therapy works: regions/languages, therapist counts, session format, current starting prices per region, and links to browse therapists or take the matching quiz.',
      inputSchema: { region: z.enum(REGIONS).optional().describe('Limit to one region (en, ua, pl, ro); omit for all regions.') },
      annotations: { title: 'About Pleso', ...READ_ONLY },
    },
    async ({ region }) => {
      const regions = region ? [region] : [...REGIONS];
      const out = await Promise.all(
        regions.map(async (r) => {
          try {
            const cat = await source.getCatalog(r);
            return {
              region: r,
              language: REGION_INFO[r].name,
              audience: REGION_INFO[r].audience,
              therapy_types: Object.keys(cat.facets),
              therapists: cat.therapists.length,
              currency: REGION_MARKET[r].currency,
              therapist_languages: [...new Set(cat.therapists.flatMap((t) => t.languages))].map((c) => cat.labels[c] ?? c),
              prices: cat.prices,
              price_notes: cat.priceNotes ?? {},
              browse_url: link.catalog(r),
              matching_quiz_url: link.quiz(r),
            };
          } catch {
            return { region: r, language: REGION_INFO[r].name, audience: REGION_INFO[r].audience, browse_url: link.catalog(r), matching_quiz_url: link.quiz(r) };
          }
        }),
      );
      return ok({
        about:
          'Pleso is an online psychotherapy platform. Therapists are vetted for education and experience; sessions are 50-minute video calls (80 minutes for couples) booked and paid on pleso.me. The price is the same for every therapist in a region. Clients can switch therapist at any time.',
        who_it_is_for:
          'Adults aged 18 and over. Therapists are not listed by experience with children or teenagers; the Terms describe a parent/guardian process for minors.',
        choosing_a_region: [
          'Pick the region by the language of therapy, not by where the person lives: en works worldwide.',
          'Russian speakers: region ua with language "Russian".',
          'Moldova and Romanian speakers abroad: region ro.',
          'No region exists for other languages (German, Spanish…). A few therapists in a region speak them: search with the language filter and check therapist_languages.',
          'Couple therapy is offered only in ua and pl.',
          'Prices are charged in the region currency (en GBP, ua UAH, pl PLN, ro RON).',
        ],
        how_to_start: [
          'Pick a therapist (search_therapists) or take the free matching quiz.',
          "Open the therapist's profile_url on pleso.me, choose a time slot, and pay for a single session or a bundle (the \"from\" prices are bundle prices; a single session costs more).",
          'Join the video session from the Pleso account at the booked time.',
        ],
        regions: out,
        website: 'https://pleso.me',
        safety: SAFETY_NOTE,
      });
    },
  );

  // ---------------------------------------------------------------- crisis
  server.registerTool(
    'get_crisis_resources',
    {
      title: 'Crisis and emergency contacts',
      description:
        'Emergency number and crisis/suicide-prevention lines for a country: Ukraine, Poland, Romania, Moldova, UK, Ireland, US, Canada, Australia and most of Europe; other countries get the international helpline directory. For situations where someone may be in danger or thinking about suicide or self-harm.',
      inputSchema: {
        country: z.string().max(40).optional().describe('ISO country code or English country name where the person is, e.g. "PL", "Ukraine", "Moldova". Omit if unknown.'),
      },
      annotations: { title: 'Crisis and emergency contacts', ...READ_ONLY },
    },
    async ({ country }) => {
      const r = crisisResources(country);
      return ok({
        message:
          'If you are in immediate danger, call your local emergency number now. You do not have to go through this alone — these services are free and confidential.',
        country: r.known?.country ?? country ?? null,
        emergency_number: r.known?.emergency_number ?? GENERIC_EMERGENCY,
        ...(country && !r.resources
          ? { country_note: 'No verified crisis line is on file for this country; use the directory below to find a local one.' }
          : {}),
        crisis_lines: [...(r.resources?.lines ?? []), r.fallback],
        note: 'Pleso therapists can help with ongoing support, but Pleso is not an emergency service.',
      });
    },
  );

  // ---------------------------------------------------------------- prompt
  server.registerPrompt(
    'find_a_therapist',
    {
      title: 'Find a therapist on Pleso',
      description: 'Guided conversation to find a suitable Pleso therapist.',
      argsSchema: {
        what_is_going_on: z.string().optional().describe('A few words about what the person wants help with.'),
        language: z.string().optional().describe('Language for therapy (English, Ukrainian, Polish, Romanian).'),
      },
    },
    ({ what_is_going_on, language }) => ({
      messages: [
        {
          role: 'user',
          content: {
            type: 'text',
            text:
              `Help me find a therapist on Pleso.${what_is_going_on ? ` What I'd like help with: ${what_is_going_on}.` : ''}${language ? ` Preferred language: ${language}.` : ''}\n\n` +
              'Ask me briefly about anything missing (main concerns, language, individual or couple therapy, any preference for therapist gender or method), then use search_therapists and show the top 3 matches with why each fits and their profile links. ' +
              'If anything I say suggests I might be in danger, show crisis resources first.',
          },
        },
      ],
    }),
  );

  return server;
}
