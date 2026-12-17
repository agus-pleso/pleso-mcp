import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { beforeAll, describe, expect, it } from 'vitest';
import { PlesoWebCatalog, type Region, utmSourceFromUserAgent } from '../src/catalog.js';
import { createServer } from '../src/server.js';
import { type Availability, type SlotSource, availabilityFactor, summarise } from '../src/slots.js';
import { catalogHtml, therapistRaw } from './fixture.js';

// 25 therapists across 2 pages to exercise pagination.
const all = Array.from({ length: 25 }, (_, i) =>
  therapistRaw(`d${String(i).padStart(7, '0')}-0000-0000-0000-000000000000`, `Therapist ${i}`, {}, {
    'issue.personal.anxiety_fear': String((i % 5) + 1),
    'issue.personal.sleep': String(((i + 2) % 5) + 1),
  }),
);
const fetched: string[] = [];
const fakeFetch = async (url: string) => {
  fetched.push(url);
  const page = Number(new URL(url).searchParams.get('page') ?? 1);
  return catalogHtml(all.slice((page - 1) * 20, page * 20), { count: all.length });
};

let client: Client;
beforeAll(async () => {
  const server = createServer(new PlesoWebCatalog(fakeFetch));
  const [a, b] = InMemoryTransport.createLinkedPair();
  await server.connect(a);
  client = new Client({ name: 'test', version: '0' });
  await client.connect(b);
});

const call = async (name: string, args: Record<string, unknown>) => {
  const r = await client.callTool({ name, arguments: args });
  return r as { isError?: boolean; structuredContent?: any; content: { type: string; text: string }[] };
};

describe('MCP server', () => {
  it('exposes read-only annotated tools', async () => {
    const { tools } = await client.listTools();
    expect(tools.map((t) => t.name).sort()).toEqual([
      'get_crisis_resources',
      'get_pleso_info',
      'get_therapist_profile',
      'list_concerns',
      'search_therapists',
    ]);
    for (const t of tools) {
      expect(t.title ?? t.annotations?.title).toBeTruthy();
      expect(t.annotations).toMatchObject({ readOnlyHint: true, destructiveHint: false, openWorldHint: false });
      expect(t.name.length).toBeLessThanOrEqual(64);
    }
  });

  it('searches across all pages and returns profile links', async () => {
    const r = await call('search_therapists', { region: 'en' as Region, concerns: ['anxiety', 'insomnia'], limit: 3 });
    expect(r.isError).toBeFalsy();
    const s = r.structuredContent;
    // Only therapists at level 3+ on both concerns are full matches (5 of 25); the rest cover one of the two.
    expect(s.total_matching_therapists).toBe(5);
    expect(s.partially_matching_therapists).toBe(20);
    expect(s.therapists_in_region).toBe(25);
    expect(s.therapists.every((t: any) => t.match === 'full' && t.not_covered.length === 0)).toBe(true);
    expect(s.interpreted_as.concerns.map((c: any) => c.code)).toEqual(['issue.personal.anxiety_fear', 'issue.personal.sleep']);
    expect(s.therapists).toHaveLength(3);
    expect(s.therapists[0].profile_url).toMatch(/^https:\/\/pleso\.me\/en\/therapists\?psychologist_id=.+utm_source=ai_assistant/);
    expect(s.safety).toMatch(/not an emergency service/);
    expect(fetched.filter((u) => u.includes('page=2'))).toHaveLength(1);
    // JSON text mirror for clients without structuredContent support
    expect(JSON.parse(r.content[0]!.text).therapists).toHaveLength(3);
  });

  it('serves the cached catalog on subsequent calls', async () => {
    const before = fetched.length;
    await call('list_concerns', { region: 'en' });
    expect(fetched.length).toBe(before);
  });

  it('returns a profile and a helpful error for unknown ids', async () => {
    const search = await call('search_therapists', { concerns: ['anxiety'], limit: 1 });
    const id = search.structuredContent.therapists[0].id;
    const p = await call('get_therapist_profile', { therapist_id: id, region: 'en' });
    expect(p.structuredContent.education[0].title).toBe('MSc Counselling');
    const missing = await call('get_therapist_profile', { therapist_id: '00000000-dead-beef-0000-000000000000' });
    expect(missing.isError).toBe(true);
  });

  it('rejects couple therapy where not offered', async () => {
    const r = await call('search_therapists', { therapy_type: 'couple', concerns: ['conflict'] });
    expect(r.isError).toBe(true);
    expect(r.content[0]!.text).toMatch(/not offered/);
  });

  it('returns crisis resources with a fallback', async () => {
    const pl = await call('get_crisis_resources', { country: 'Poland' });
    expect(pl.structuredContent.crisis_lines.map((l: any) => l.contact)).toContain('800 70 2222');
    const unknown = await call('get_crisis_resources', { country: 'Atlantis' });
    expect(unknown.structuredContent.crisis_lines[0].url).toBe('https://findahelpline.com');
    // A known country never gets the generic "112 · 911" line.
    const md = await call('get_crisis_resources', { country: 'Moldova' });
    expect(md.structuredContent.country).toBe('Moldova');
    expect(md.structuredContent.emergency_number).toBe('112');
    expect(md.structuredContent.crisis_lines.length).toBeGreaterThan(1);
    const bg = await call('get_crisis_resources', { country: 'BG' });
    expect(bg.structuredContent.emergency_number).toBe('112');
    // The paused Lifeline Ukraine number must not come back.
    const ua = await call('get_crisis_resources', { country: 'UA' });
    expect(JSON.stringify(ua.structuredContent)).not.toContain('7333');
  });

  it('recovers every therapist when the site shuffles page order', async () => {
    let calls = 0;
    const shuffled = async (url: string) => {
      const page = Number(new URL(url).searchParams.get('page') ?? 1);
      // First read of page 2 repeats page 1's people; later reads are correct.
      const slice = page === 2 && calls++ === 0 ? all.slice(0, 5) : all.slice((page - 1) * 20, page * 20);
      return catalogHtml(slice, { count: all.length });
    };
    const cat = await new PlesoWebCatalog(shuffled).getCatalog('en');
    expect(cat.therapists).toHaveLength(25);
  });

  it('degrades gracefully when pleso.me is down', async () => {
    const server = createServer(new PlesoWebCatalog(async () => { throw new Error('boom'); }));
    const [a, b] = InMemoryTransport.createLinkedPair();
    await server.connect(a);
    const c = new Client({ name: 't', version: '0' });
    await c.connect(b);
    const r = (await c.callTool({ name: 'search_therapists', arguments: { region: 'pl', concerns: ['stress'] } })) as any;
    expect(r.isError).toBe(true);
    expect(r.content[0].text).toContain('https://pleso.me/pl/therapists/all');
  });

  it('returns nobody when no term is recognised, and flags partly recognised requests', async () => {
    const none = await call('search_therapists', { concerns: ['xylophone'] });
    expect(none.structuredContent.therapists).toEqual([]);
    expect(none.structuredContent.unrecognised_terms).toEqual(['xylophone']);
    expect(none.structuredContent.notes.join(' ')).toMatch(/list_concerns/);
    const part = await call('search_therapists', { concerns: ['xylophone', 'anxiety'], limit: 1 });
    expect(part.structuredContent.unrecognised_terms).toEqual(['xylophone']);
    expect(part.structuredContent.therapists[0].match_score).toBeLessThan(100);
  });

  it('shows a profile the way pleso.me does: main expertise, not every skill', async () => {
    const raw = therapistRaw('e0000000-0000-0000-0000-000000000001', 'Eve E', {}, {
      'issue.personal.anxiety_fear': '5',
      'issue.personal.sleep': '4',
      'issue.personal.divorce': '3',
      'issue.personal.loss_grief': '1',
      'modality.personal.cbt': '3',
      'modality.personal.emdr': '2',
      'modality.personal.gestalt_therapy': '1',
      'group.personal.lgbt': '3',
      'group.personal.veterans': '1',
    });
    const server = createServer(new PlesoWebCatalog(async () => catalogHtml([raw])));
    const [a, b] = InMemoryTransport.createLinkedPair();
    await server.connect(a);
    const c = new Client({ name: 't', version: '0' });
    await c.connect(b);
    const p = ((await c.callTool({ name: 'get_therapist_profile', arguments: { therapist_id: raw.worker_id } })) as any).structuredContent;
    expect(p.main_expertise).toEqual(['Anxiety and Fear']);
    expect(p.also_works_with).toEqual(['Sleep Problems and Insomnia']);
    expect(p.can_also_take).toEqual(['Breakup and Divorce']);
    expect(p.does_not_work_with).toEqual(['Grief and Loss']);
    expect(p.main_methods).toEqual(['Cognitive Behavioural Therapy (CBT)']);
    expect(p.also_uses_methods).toEqual(['EMDR']);
    expect(p.experienced_with_client_groups).toEqual(['LGBTQ+ People']);
    expect(p.price[0].price_explained).toMatch(/Same price for every therapist/);
  });

  it('puts therapists with no free slots last and reports availability', async () => {
    const avail = (days: number | null, week: number): Availability => ({
      next_open_day: days === null ? null : '2026-12-20',
      days_until_next_slot: days,
      open_slots_next_7_days: week,
      open_slots_next_30_days: week,
    });
    // Both are full matches with the same score; "busy" would come first by catalog order.
    const raws = ['busy', 'free'].map((n, i) =>
      therapistRaw(`f000000${i}-0000-0000-0000-000000000000`, n, {}, { 'issue.personal.anxiety_fear': '5' }),
    );
    const slots: SlotSource = {
      getAvailability: async (_r, _t, ids) =>
        new Map(ids.map((id) => [id, id.startsWith('f0000000') ? avail(null, 0) : avail(1, 12)])),
    };
    const server = createServer(new PlesoWebCatalog(async () => catalogHtml(raws)), { slots, utmSource: 'claude' });
    const [a, b] = InMemoryTransport.createLinkedPair();
    await server.connect(a);
    const c = new Client({ name: 't', version: '0' });
    await c.connect(b);
    const s = ((await c.callTool({ name: 'search_therapists', arguments: { concerns: ['anxiety'] } })) as any).structuredContent;
    expect(s.therapists.map((t: any) => t.name)).toEqual(['free', 'busy']);
    expect(s.therapists[0].availability.summary).toBe('Next open slot tomorrow.');
    expect(s.therapists[1].availability.summary).toBe('No open slots in the next month.');
    expect(s.therapists[0].profile_url).toContain('utm_source=claude');
  });

  it('summarises slots and weighs availability like the pleso.me catalog', () => {
    const a = summarise(['2026-12-18T09:00:00.000Z', '2026-12-19T10:00:00.000Z', '2026-12-30T10:00:00.000Z'], '2026-12-18T12:00:00.000Z');
    expect(a).toEqual({ next_open_day: '2026-12-19', days_until_next_slot: 1, open_slots_next_7_days: 1, open_slots_next_30_days: 2 });
    expect(availabilityFactor(undefined)).toBe(1);
    expect(availabilityFactor({ ...a, days_until_next_slot: null, next_open_day: null })).toBe(0);
    expect(availabilityFactor({ ...a, open_slots_next_7_days: 10 })).toBe(1);
    expect(availabilityFactor({ ...a, days_until_next_slot: 12, open_slots_next_7_days: 10 })).toBeCloseTo(0.8);
  });

  it('names the calling assistant in link tags from a fixed list only', () => {
    expect(utmSourceFromUserAgent('Claude-User/1.0')).toBe('claude');
    expect(utmSourceFromUserAgent('openai-mcp/1.0.0')).toBe('chatgpt');
    expect(utmSourceFromUserAgent('curl/8.0 <script>')).toBe('ai_assistant');
    expect(utmSourceFromUserAgent(undefined)).toBe('ai_assistant');
    expect(utmSourceFromUserAgent('Google')).toBe('ai_assistant'); // what Firebase's proxy sends for everyone
  });

  it('leads with safety for risk words and says Pleso is for adults', async () => {
    const risk = (await call('search_therapists', { concerns: ['suicidal thoughts', 'anxiety'], limit: 1 })).structuredContent;
    expect(risk.safety_alert).toMatch(/SAFETY FIRST/);
    expect(risk.notes[0]).toMatch(/SAFETY FIRST/);
    expect(risk.unrecognised_terms).toEqual([]); // not treated as an unknown word, no score penalty
    expect(risk.interpreted_as.concerns.map((c: any) => c.code)).toEqual(['issue.personal.anxiety_fear']);
    const teen = (await call('search_therapists', { concerns: ['anxiety'], client_groups: ['teenagers'], limit: 1 })).structuredContent;
    expect(teen.notes.join(' ')).toMatch(/adults aged 18 and over/);
    expect(teen.unrecognised_terms).toEqual([]);
    const info = (await call('get_pleso_info', { region: 'en' })).structuredContent;
    expect(info.who_it_is_for).toMatch(/18/);
    expect(info.regions[0].currency).toBe('GBP');
  });

  it('lists results by score, states the date, and says when nobody uses a method', async () => {
    const s = (await call('search_therapists', { concerns: ['anxiety'], limit: 10 })).structuredContent;
    const scores = s.therapists.map((t: any) => t.match_score);
    expect(scores).toEqual([...scores].sort((a, b) => b - a));
    expect(s.today).toMatch(/^\d{4}-\d\d-\d\d$/);
    expect(s.time_zone).toBe('Europe/London');
    expect(s.therapists[0].education).toEqual(['MSc Counselling']);
    const emdr = (await call('search_therapists', { concerns: ['anxiety'], methods: ['EMDR'] })).structuredContent;
    expect(emdr.therapists_using_requested_methods).toEqual({ with_these_filters: 0, in_region: 0 });
    expect(emdr.notes.join(' ')).toMatch(/lists EMDR as a method/);
  });

  it('puts the main diploma first', async () => {
    const raw = therapistRaw('a9000000-0000-0000-0000-000000000001', 'Dana D', {
      diplomas: [
        { type: 'additional_diploma', title: 'Weekend seminar', description: '2020' },
        { type: 'main_diploma', title: 'MA Psychology', description: '2012' },
      ],
    }, { 'issue.personal.anxiety_fear': '5' });
    const cat = await new PlesoWebCatalog(async () => catalogHtml([raw])).getCatalog('en');
    expect(cat.therapists[0]!.diplomas.map((d) => d.title)).toEqual(['MA Psychology', 'Weekend seminar']);
  });

  it('keeps re-reading shuffled pages, page 1 included, until everyone is found', async () => {
    let reads = 0;
    // Every read of every page returns a different window of the list, as pleso.me does.
    const shuffling = async (url: string) => {
      const page = Number(new URL(url).searchParams.get('page') ?? 1);
      const shift = (reads++ * 7) % all.length;
      const rotated = [...all.slice(shift), ...all.slice(0, shift)];
      // Page 2 always repeats part of page 1 on the first pass.
      const start = reads <= 2 ? 0 : (page - 1) * 20;
      return catalogHtml(rotated.slice(start, start + (page === 1 ? 20 : 5)), { count: all.length });
    };
    const cat = await new PlesoWebCatalog(shuffling).getCatalog('en');
    expect(cat.therapists).toHaveLength(25);
  });

  it('can sort by soonest availability', async () => {
    const raws = ['late', 'soon'].map((n, i) =>
      therapistRaw(`b100000${i}-0000-0000-0000-000000000000`, n, {}, { 'issue.personal.anxiety_fear': i === 0 ? '5' : '3' }),
    );
    const slots: SlotSource = {
      getAvailability: async (_r, _t, ids) =>
        new Map(
          ids.map((id) => {
            const days = id.startsWith('b1000000') ? 6 : 0;
            return [id, { next_open_day: '2026-12-20', days_until_next_slot: days, open_slots_next_7_days: 12, open_slots_next_30_days: 12 }];
          }),
        ),
    };
    const server = createServer(new PlesoWebCatalog(async () => catalogHtml(raws)), { slots });
    const [a, b] = InMemoryTransport.createLinkedPair();
    await server.connect(a);
    const c = new Client({ name: 't', version: '0' });
    await c.connect(b);
    const run = async (sort?: string) =>
      ((await c.callTool({ name: 'search_therapists', arguments: { concerns: ['anxiety'], ...(sort ? { sort } : {}) } })) as any).structuredContent;
    expect((await run()).therapists.map((t: any) => t.name)).toEqual(['late', 'soon']); // best match first
    const s = await run('soonest_available');
    expect(s.therapists.map((t: any) => t.name)).toEqual(['soon', 'late']);
    expect(s.sorted_by).toBe('soonest_available');
    expect(s.counts_explained).toMatch(/strong_matches/);
  });
});
