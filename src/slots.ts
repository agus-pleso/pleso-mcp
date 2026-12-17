/**
 * Open booking slots, read from the same public endpoint pleso.me's booking widget
 * calls. Requests carry only the region, the session type and therapist ids.
 *
 * Slot times come back without a time zone (each therapist's own local time), so this
 * module only reports the day a therapist is next free and how many slots are open
 * soon. The exact time is chosen on the booking page, which shows it in the visitor's
 * own time zone.
 */
import type { Region, TherapyType } from './catalog.js';
import { SLOTS_API, parseSlot, regionNow } from './feed.js';

const SLOT_SERVICE: Record<TherapyType, string> = { individual: 'personal', couple: 'couple' };
const TTL_MS = Number(process.env.SLOTS_TTL_SECONDS ?? 600) * 1000;
const TIMEOUT_MS = Number(process.env.SLOTS_TIMEOUT_MS ?? 4000);
const DAY_MS = 24 * 3600 * 1000;

export interface Availability {
  /** First day with an open slot, YYYY-MM-DD, or null when nothing is open in the next month. */
  next_open_day: string | null;
  /** Whole days from today until that day (0 = today). */
  days_until_next_slot: number | null;
  open_slots_next_7_days: number;
  open_slots_next_30_days: number;
}

export interface SlotSource {
  /** Availability per therapist id. Therapists the endpoint could not answer for are simply absent. */
  getAvailability(region: Region, type: TherapyType, ids: string[], now?: Date): Promise<Map<string, Availability>>;
}

export function summarise(slots: string[], localNow: string): Availability {
  const future = slots.filter((s) => s > localNow).sort();
  const today = Date.parse(`${localNow.slice(0, 10)}T00:00:00.000Z`);
  const dayDiff = (iso: string) => Math.round((Date.parse(`${iso.slice(0, 10)}T00:00:00.000Z`) - today) / DAY_MS);
  const first = future[0];
  return {
    next_open_day: first ? first.slice(0, 10) : null,
    days_until_next_slot: first ? dayDiff(first) : null,
    open_slots_next_7_days: future.filter((s) => dayDiff(s) < 7).length,
    open_slots_next_30_days: future.length,
  };
}

/**
 * How pleso.me's own catalog weighs availability (core_api `parsing_utils`): a first slot
 * within 2 days is ideal, each later day costs 2%, nothing within 21 days sinks the
 * therapist; fewer than 10 slots in the coming week costs 2.5% per missing slot.
 */
export function availabilityFactor(a: Availability | undefined): number {
  if (!a) return 1; // unknown: do not punish
  if (a.days_until_next_slot === null || a.days_until_next_slot > 21) return 0;
  const time = 1 - 0.02 * Math.max(0, a.days_until_next_slot - 2);
  const count = 1 - 0.025 * Math.max(0, 10 - a.open_slots_next_7_days);
  return Math.max(0, time * count);
}

async function fetchJson(url: string): Promise<unknown> {
  const res = await fetch(url, {
    headers: { 'User-Agent': 'PlesoMCP/0.2 (+https://pleso.me)', Accept: 'application/json' },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`slots → HTTP ${res.status}`);
  return res.json();
}

export class PlesoSlots implements SlotSource {
  private cache = new Map<string, { slots: string[]; expires: number }>();

  constructor(private readonly fetcher: (url: string) => Promise<unknown> = fetchJson) {}

  async getAvailability(region: Region, type: TherapyType, ids: string[], now = new Date()): Promise<Map<string, Availability>> {
    const key = (id: string) => `${region}:${type}:${id}`;
    const missing = ids.filter((id) => (this.cache.get(key(id))?.expires ?? 0) <= Date.now());
    if (missing.length) {
      try {
        const params = new URLSearchParams({ config_id: region, service_name: SLOT_SERVICE[type] });
        for (const id of missing) params.append('worker_id', id);
        const rows = await this.fetcher(`${SLOTS_API}?${params}`);
        if (Array.isArray(rows)) {
          for (const row of rows) {
            const id = typeof row?.worker_id === 'string' ? row.worker_id.toLowerCase() : null;
            if (!id || !Array.isArray(row.slots_start_time)) continue;
            const slots = (row.slots_start_time as unknown[])
              .map((s) => (typeof s === 'string' ? parseSlot(s) : null))
              .filter((s): s is string => s !== null);
            this.cache.set(key(id), { slots, expires: Date.now() + TTL_MS });
          }
        }
      } catch (err) {
        // Availability is a nicety: answer without it rather than fail the search.
        console.warn('[pleso-mcp] slots unavailable:', (err as Error).message);
      }
    }
    const localNow = regionNow(now, region);
    const out = new Map<string, Availability>();
    for (const id of ids) {
      const hit = this.cache.get(key(id));
      if (hit) out.set(id, summarise(hit.slots, localNow));
    }
    return out;
  }
}
