# Pleso Therapy — MCP server

A universal [Model Context Protocol](https://modelcontextprotocol.io) server that lets any AI assistant —
Claude, ChatGPT, Gemini, Perplexity, Copilot, Cursor… — help people **find a Pleso therapist for their concerns**.

- **Live endpoint:** `https://mcp.pleso.me/mcp`
  (Firebase App Hosting, project `product-team-products`, backend `pleso-mcp`; Streamable HTTP, no auth, read-only)
- **Public pages** (same host): `/docs` (setup guide), `/privacy` (connector privacy notice, noindex), `/logo.png`, `/robots.txt`. Source: `src/pages.ts`
- **Local:** `npx @pleso/mcp-server` (stdio)
- **Data:** Pleso's public therapist catalog (same data as `pleso.me/{region}/therapists/all`), cached 30 min
- **Privacy:** no accounts, no cookies, no storage; search terms are never logged

## Tools

| Tool | What it does |
|---|---|
| `search_therapists` | Finds therapists who work with up to 5 concerns (plain words in EN/UA/PL/RO such as "anxiety", "вигорання", "żałoba", or codes), using the pleso.me catalog rules (see "Matching rules"). Filters: region, individual/couple, therapist gender/age, language, methods, client groups. Returns match score, full/partial match, why they match, next free day, bio excerpt, photo, intro video, profile/booking link. |
| `list_concerns` | Concerns, methods, client groups and languages available per region (codes + English/local labels). |
| `get_therapist_profile` | Full public profile, laid out like pleso.me: bio, education, main expertise, also works with, does not work with, main methods, client groups, languages, next free day, price. |
| `get_pleso_info` | How Pleso works, regions, therapist counts, live starting prices, quiz/catalog links. |
| `get_crisis_resources` | Emergency number + verified crisis lines for about 30 countries (UA, PL, RO, MD, GB, IE, US, CA, AU and most of Europe) with findahelpline.com fallback. |

Plus a `find_a_therapist` prompt. All tools are annotated `readOnlyHint: true, destructiveHint: false, openWorldHint: false`.

**Regions** = therapy language: `en` (English, worldwide · individual), `ua` (Ukrainian · individual + couple),
`pl` (Polish · individual + couple), `ro` (Romanian · individual). Each region has its own concern taxonomy; English
terms are matched against all of them.

**How matching works:** each Pleso therapist publishes a 1–5 level for each concern. The score is the mean level
across the requested concerns (0–100), minus a penalty for any concern below "experienced" (3), plus small bonuses for
preferred methods / client groups. Ties break on years of experience. No paid placement.

## Develop

```bash
npm install
npm test            # unit + in-memory MCP tests (no network)
npm run dev         # http://localhost:8080/mcp
node scripts/smoke.mjs http://localhost:8080/mcp   # live end-to-end check against pleso.me
npx @modelcontextprotocol/inspector              # interactive testing
```

Env vars: `PORT` (8080), `CATALOG_TTL_SECONDS` (1800), `CATALOG_MAX_ROUNDS` (12), `WARM_UP` (true),
`PLESO_BASE_URL` (https://pleso.me), `OPENAI_APPS_CHALLENGE` (ChatGPT domain-verification token).

## Deploy (Firebase App Hosting — Product Team - Products)

Deployed from local source (no GitHub link needed), same as the `care-roster` backend in that project:

```bash
npm test
firebase deploy --only apphosting:pleso-mcp --project product-team-products
node scripts/smoke.mjs https://mcp.pleso.me/mcp
```

- Runtime settings live in `apphosting.yaml` (1 always-on instance, max 4, 1 vCPU, 512 MiB).
- On startup the server loads the whole catalog **before** accepting traffic (max 90 s, `WARM_UP_MAX_SECONDS`), so a new
  rollout keeps the old revision serving until the new one is warm. After that, expired data is served instantly
  while it refreshes in the background — users never wait on pleso.me.
- Health check: `GET /health` (`/healthz` is reserved by Google's edge on App Hosting/Cloud Run).
- Logs: Firebase console → App Hosting → pleso-mcp → Logs (or Cloud Logging, service `pleso-mcp`).
- **Custom domain `mcp.pleso.me` since 2026-12-17** (DNS at GoDaddy, domain added on the `pleso-mcp` backend). The original
  Firebase URL `https://pleso-mcp--product-team-products.europe-west4.hosted.app` must keep working: connectors installed before the
  change still call it. Never delete or move the
  `pleso-mcp` backend: the URL is tied to it, so a move breaks every installed connector and listing. If a move is ever
  needed, add a custom domain first, then update the listings.

A `Dockerfile` is also included for any other container host.

## Connect it

| Client | How |
|---|---|
| **Claude** (web/desktop/mobile) | Settings → Connectors → Add custom connector → `https://mcp.pleso.me/mcp` |
| **ChatGPT** | Settings → Apps & Connectors → Advanced → Developer mode → Create → URL `https://mcp.pleso.me/mcp`, auth: none |
| **Perplexity** | Settings → Connectors / Plugins → Add custom → MCP connector → URL, auth: none |
| **Gemini CLI** | `gemini extensions install https://github.com/<org>/pleso-mcp` (uses `gemini-extension.json`) |
| **Claude Code** | `claude mcp add --transport http pleso https://mcp.pleso.me/mcp` |
| **VS Code / Cursor** | `{"servers":{"pleso":{"type":"http","url":"https://mcp.pleso.me/mcp"}}}` |
| **Claude Desktop (local)** | `{"mcpServers":{"pleso":{"command":"npx","args":["-y","@pleso/mcp-server"]}}}` |

## Publish to marketplaces

See **[docs/PUBLISHING.md](docs/PUBLISHING.md)** — step-by-step for the Claude Connectors Directory, ChatGPT app
directory, MCP Registry (→ VS Code/GitHub), Gemini CLI gallery, Perplexity, Smithery, Glama, mcp.so — with
ready-to-paste listing copy, example prompts and test cases. Privacy policy draft: [docs/PRIVACY.md](docs/PRIVACY.md).

## Crisis resources

`src/crisis.ts` was checked on 2026-12-17 against each operator's own site or a government page. **Re-verify every
number before each release.** Only confirmed lines are listed; findahelpline.com is always returned as a fallback.
Changes on 2026-12-17: Lifeline Ukraine (7333) is paused and was replaced; Moldova has no national adult
suicide-prevention phone line, so it lists a youth line and an online service; Bulgaria has the emergency number only.

## Matching rules

The server follows the pleso.me catalog (`core_api` → `catalogue_adapter.py`, `SKILL_THRESHOLDS`), so results agree with
what a visitor sees on the site:

- Published levels: concerns 1–5, methods and client groups 1–3. **Level 1 means "does not work with this".**
- A therapist counts for a concern from level 3, and for a method or client group from level 2. Several concerns are
  AND, several client groups are AND, several methods are OR. Those are *full* matches (`total_matching_therapists`).
  Therapists who cover only some of the concerns are returned after them, marked `partial`.
- Score: level 5 = 100, 4 = 80, 3 = 60 per concern, averaged; lower when the method/group is weaker or when part of the
  request was not recognised. With no recognised term at all, nobody is returned.
- Order: full matches first, then by score; sooner availability only breaks ties (first free slot within 2 days is
  ideal, −2% per later day). Therapists with nothing free within 21 days go last, as on the site.
- `sort: "soonest_available"` lists the matches by earliest free slot instead (for "who is free first?").
- Risk words (suicide, self-harm, "crisis" on its own; EN/UA/RU/PL/RO, list in `src/synonyms.ts`) are not a search
  topic: the result leads with a safety instruction and only therapists who say they work with people with suicidal
  thoughts count as full matches.
- Pleso is for adults (18+). A search that mentions a child or teenager gets a note saying so.
- When a requested method is not used by anyone matching the filters, the result says so and gives the regional count.
- A specific topic wins over a broader one ("gaming addiction" → behavioural addictions only; see `SUPERSEDES`).
- Profiles show what the site shows: main expertise (5), also works with (4), does not work with (1), main methods (3).
- Prices are per region and session type, never per therapist. The "from" price is the bundle price.
- Free slots come from the public `available_slots` endpoint (`src/slots.ts`, cached 10 min, `SLOTS=false` turns it off).
  Slot times have no time zone, so only the next free *day* and slot counts are reported.
- Terms in Ukrainian, Russian, Polish and Romanian are understood through `src/synonyms.ts`.
- Links carry `utm_source` = the calling assistant (`claude`, `chatgpt`, …) when the User-Agent shows it, else
  `ai_assistant`. **On Firebase App Hosting it is always `ai_assistant`**: the proxy replaces every caller's User-Agent
  with "Google". Telling assistants apart needs another signal (for example a separate URL path per listing).

## Known limitations / roadmap

1. **Data source is the public catalog HTML.** pleso.me's default sort is partly randomised, so the loader re-reads
   pages until it has everyone (currently ~99%: en 49/50, ua 257/259, pl 163/163, ro 85/85). **Ask the backend team for a
   stable JSON endpoint** (e.g. `GET /api/public/catalog?region=en`) and implement it as another `CatalogSource` in
   `src/catalog.ts` — no other code changes needed.
2. No live availability / next free slot yet — a natural next tool once the backend exposes it.
3. Booking stays on pleso.me (no OAuth). If in-chat booking is ever wanted, it needs OAuth 2.1 + a separate review.
