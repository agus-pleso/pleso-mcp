import { describe, expect, it } from 'vitest';
import { buildCatalog, parseCatalogPage } from '../src/catalog.js';
import { isMinorTerm, isRiskTerm, rankTherapists, resolveLanguage, resolveTerms } from '../src/match.js';
import { catalogHtml, therapistRaw } from './fixture.js';

const now = new Date('2026-11-11');
const page = parseCatalogPage(
  catalogHtml([
    therapistRaw('a1111111-0000-0000-0000-000000000001', 'Anna A', {}, {
      'issue.personal.anxiety_fear': '5',
      'issue.personal.sleep': '5',
      'issue.personal.mood_disorders': '2',
      'modality.personal.cbt': '3',
    }),
    therapistRaw('b2222222-0000-0000-0000-000000000002', 'Bob B', { gender: 'male', experience_start_date: '2005-01-01' }, {
      'issue.personal.anxiety_fear': '4',
      'issue.personal.sleep': '4',
      'issue.personal.mood_disorders': '4',
      'group.personal.veterans': '3',
    }),
    therapistRaw('c3333333-0000-0000-0000-000000000003', 'Cara C', { active_services: ['personal', 'couple'], birthdate: '2000-05-05' }, {
      'issue.personal.anxiety_fear': '1',
      'language.ukrainian': '1',
    }),
  ]),
  'en',
  now,
);
const cat = buildCatalog('en', [page], page.localLabels, now);
const concerns = cat.facets.individual!.concerns;

describe('parsing', () => {
  it('normalizes therapists, languages, prices and facets', () => {
    expect(cat.therapists).toHaveLength(3);
    const a = cat.therapists[0]!;
    expect(a.experienceYears).toBe(11);
    expect(a.languages).toEqual(['language.english']);
    expect(a.scores['issue.personal.anxiety_fear']).toBe(5);
    expect(cat.therapists[2]!.therapyTypes).toEqual(['individual', 'couple']);
    expect(cat.prices.individual).toBe('from €59 / session');
    expect(concerns.find((c) => c.code === 'issue.personal.sleep')?.label).toBe('Sleep Problems and Insomnia');
  });
  it('throws on an unexpected page', () => {
    expect(() => parseCatalogPage('<html></html>', 'en')).toThrow();
  });
});

describe('resolveTerms', () => {
  it('accepts codes, slugs, labels and synonyms', () => {
    const { resolved, unmatched } = resolveTerms(
      ['issue.personal.sleep', 'anxiety-fear', 'depression', 'burnout', 'my breakup', 'grieving'],
      concerns,
    );
    expect(resolved.map((r) => r.code)).toEqual([
      'issue.personal.sleep',
      'issue.personal.anxiety_fear',
      'issue.personal.mood_disorders',
      'issue.personal.work_life_balance',
      'issue.personal.divorce',
      'issue.personal.loss_grief',
    ]);
    expect(unmatched).toEqual([]);
  });
  it('splits a compound phrase into several concerns', () => {
    const { resolved } = resolveTerms(['anxiety and insomnia'], concerns);
    expect(resolved.map((r) => r.code).sort()).toEqual(['issue.personal.anxiety_fear', 'issue.personal.sleep']);
  });
  it('reports unknown terms', () => {
    expect(resolveTerms(['xylophone'], concerns).unmatched).toEqual(['xylophone']);
  });
  it('resolves methods and groups', () => {
    expect(resolveTerms(['CBT'], cat.facets.individual!.methods).resolved[0]?.code).toBe('modality.personal.cbt');
    expect(resolveTerms(['military'], cat.facets.individual!.client_groups).resolved[0]?.code).toBe('group.personal.veterans');
  });
  it('resolves languages', () => {
    expect(resolveLanguage('English', cat)).toBe('language.english');
    expect(resolveLanguage('uk', cat)).toBe('language.ukrainian');
    expect(resolveLanguage('klingon', cat)).toBeNull();
  });
});

describe('resolveTerms in other languages', () => {
  const ua = [
    { code: 'issue.personal.loss_grief', slug: 'loss-grief', label: 'Grief and Loss', local_label: 'Робота з втратою та горюванням' },
    { code: 'issue.personal.motivation', slug: 'motivation', label: 'Loss of Motivation', local_label: 'Втрата мотивації' },
    { code: 'issue.personal.anxiety_fear', slug: 'anxiety-fear', label: 'Anxiety and Fear', local_label: 'Тривога та страх' },
    { code: 'issue.personal.relationships_partner', slug: 'relationships-partner', label: 'Romantic Relationships', local_label: 'Стосунки з партнером' },
    { code: 'issue.personal.depression', slug: 'depression', label: 'Depression', local_label: 'Депресія' },
  ];
  const codes = (terms: string[]) => resolveTerms(terms, ua).resolved.map((r) => r.code);
  it('understands everyday Ukrainian, Polish and Romanian words', () => {
    expect(codes(['тривога'])).toEqual(['issue.personal.anxiety_fear']);
    expect(codes(['стосунки'])).toEqual(['issue.personal.relationships_partner']);
    expect(codes(['lęk'])).toEqual(['issue.personal.anxiety_fear']);
    expect(codes(['zaloba'])).toEqual(['issue.personal.loss_grief']); // typed without Polish letters
    expect(codes(['doliu'])).toEqual(['issue.personal.loss_grief']);
    expect(codes(['депресія'])).toEqual(['issue.personal.depression']);
  });
  it('maps "втрата" to grief, not to "loss of motivation"', () => {
    expect(codes(['втрата'])).toEqual(['issue.personal.loss_grief']);
  });
  it('matches the local label and returns it', () => {
    const r = resolveTerms(['Втрата мотивації'], ua).resolved[0]!;
    expect(r.code).toBe('issue.personal.motivation');
    expect(r.local_label).toBe('Втрата мотивації');
  });
  it('understands imposter syndrome', () => {
    const en = [{ code: 'issue.personal.self_esteem', slug: 'self-esteem', label: 'Low Self-Esteem' }];
    expect(resolveTerms(['imposter syndrome'], en).resolved[0]?.code).toBe('issue.personal.self_esteem');
  });
});

describe('specific topics and safety words', () => {
  const opts = [
    { code: 'issue.personal.addiction', slug: 'addiction', label: 'Substance Addictions (incl. alcohol, smoking, drugs)' },
    { code: 'issue.personal.addiction_gaming', slug: 'addiction-gaming', label: 'Behavioral Addictions (incl. gaming, gambling, porn)' },
    { code: 'issue.personal.emotional_burnout', slug: 'emotional-burnout', label: 'Emotional Burnout', local_label: 'Емоційне вигорання' },
    { code: 'issue.personal.work_life_balance', slug: 'work-life-balance', label: 'Work-Life Balance (Burnout, Motivation)' },
    { code: 'issue.personal.age_crisis', slug: 'age-crisis', label: 'Age-Related Crisis' },
  ];
  const codes = (t: string) => resolveTerms([t], opts).resolved.map((r) => r.code);
  it('keeps the specific topic only', () => {
    expect(codes('gaming addiction')).toEqual(['issue.personal.addiction_gaming']);
    expect(codes('alcohol addiction')).toEqual(['issue.personal.addiction']);
    expect(codes('burnout')).toEqual(['issue.personal.emotional_burnout']);
    expect(codes('вигорання')).toEqual(['issue.personal.emotional_burnout']);
  });
  it('still maps burnout to work-life balance where that is the only code', () => {
    expect(resolveTerms(['burnout'], opts.filter((o) => !o.code.endsWith('emotional_burnout'))).resolved[0]?.code).toBe(
      'issue.personal.work_life_balance',
    );
  });
  it('spots risk words in four languages without flagging ordinary ones', () => {
    for (const t of ['suicidal thoughts', 'crisis', 'self-harm', 'думаю покінчити з усім', 'суицид', 'myśli samobójcze', 'gânduri sinucigașe']) {
      expect(isRiskTerm(t), t).toBe(true);
    }
    for (const t of ['midlife crisis', 'anxiety', 'end my relationship', 'криза середнього віку']) expect(isRiskTerm(t), t).toBe(false);
  });
  it('spots that the client is a minor', () => {
    for (const t of ['teenagers', 'my 15-year-old son', 'child', 'підліток', 'nastolatek']) expect(isMinorTerm(t), t).toBe(true);
    for (const t of ['childhood trauma', 'parenting', 'students']) expect(isMinorTerm(t), t).toBe(false);
  });
});

describe('rankTherapists', () => {
  const base = { therapyType: 'individual' as const, methods: [] as string[], clientGroups: [] as string[] };
  it('only counts therapists who work with the concern (level 3+), like pleso.me', () => {
    const r = rankTherapists(cat.therapists, { ...base, concerns: ['issue.personal.anxiety_fear', 'issue.personal.mood_disorders'] }, now);
    // Cara does not work with either (level 1 / not listed) and is left out; Anna covers only one.
    expect(r.map((x) => [x.therapist.name, x.fit])).toEqual([['Bob B', 'full'], ['Anna A', 'partial']]);
    expect(r[0]!.score).toBe(80);
    expect(r[1]!.score).toBe(60);
  });
  it('ranks main expertise above weaker levels', () => {
    const r = rankTherapists(cat.therapists, { ...base, concerns: ['issue.personal.sleep'] }, now);
    expect(r.map((x) => [x.therapist.name, x.score])).toEqual([['Anna A', 100], ['Bob B', 80]]);
  });
  it('applies hard filters and gives no score when nothing is asked', () => {
    const run = (c: Record<string, unknown>) => rankTherapists(cat.therapists, { ...base, concerns: [], ...c } as never, now);
    const names = (c: Record<string, unknown>) => run(c).map((x) => x.therapist.name);
    expect(names({ gender: 'male' })).toEqual(['Bob B']);
    expect(names({ ageRange: '30-' })).toEqual(['Cara C']);
    expect(names({ therapyType: 'couple' })).toEqual(['Cara C']);
    expect(names({ language: 'language.ukrainian' })).toEqual(['Cara C']);
    expect(run({})[0]!.score).toBeNull();
  });
  it('treats a preferred method as a real requirement for a full match', () => {
    const r = rankTherapists(cat.therapists, { ...base, concerns: ['issue.personal.sleep'], methods: ['modality.personal.cbt'] }, now);
    expect(r[0]!.therapist.name).toBe('Anna A');
    expect(r[0]!.matchedMethods).toEqual(['modality.personal.cbt']);
    expect(r.map((x) => x.fit)).toEqual(['full', 'partial']);
    // A method-only search returns only therapists who use the method.
    const onlyMethod = rankTherapists(cat.therapists, { ...base, concerns: [], methods: ['modality.personal.cbt'] }, now);
    expect(onlyMethod.map((x) => x.therapist.name)).toEqual(['Anna A']);
  });
  it('does not read "loss of meaning" as grief', () => {
    const opts = [
      { code: 'issue.personal.loss_grief', slug: 'loss-grief', label: 'Grief and Loss' },
      { code: 'issue.personal.life_meaning', slug: 'life-meaning', label: 'Loss and Search for Meaning' },
    ];
    expect(resolveTerms(['loss of meaning'], opts).resolved.map((r) => r.code)).toEqual(['issue.personal.life_meaning']);
    expect(resolveTerms(['loss'], opts).resolved.map((r) => r.code)).toEqual(['issue.personal.loss_grief']);
  });
  it('lowers every score when part of the request was not recognised', () => {
    const r = rankTherapists(cat.therapists, { ...base, concerns: ['issue.personal.sleep'], unrecognisedShare: 0.5 }, now);
    expect(r[0]!.score).toBe(85);
  });
});
