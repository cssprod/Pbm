# The Flowering Warrior Knights — Production Studio (`Pbm`)

An AI-assisted production system and **Hanzo-native Production Studio Web App** for an anime-style kids' series (ages 6–10) about **ITF Taekwon-Do**: five boys (ages 8, 6, 6, 5, and 3½) finish every training session in the Story Circle around their ageless Korean Grandmaster (*Saseong*), stepping into the myths and meanings of the belts and 24 patterns, learning the Five Tenets, and closing every episode with an instructor-reviewed self-defense lesson.

- **Live Studio Host:** `https://cssprod-pbm.hanzo.app`
- **Backend:** Hanzo Base (`/v1/base/collections/{name}/records`), Hanzo IAM (OIDC PKCE), Hanzo AI (`https://api.hanzo.ai/v1/chat/completions`, model `enso-auto`)
- **Season 1 Plan:** [`docs/flowering-warrior-knights-plan.md`](docs/flowering-warrior-knights-plan.md) (16 episodes, White → Red Belt, Decisions `D1–D10`)
- **Pilot Brief & Script:** [`episodes/EP001-pilot-script.md`](episodes/EP001-pilot-script.md) (*"The Seed"*, White Belt, Courtesy, `SD-01`)
- **ITF Lore Source of Truth:** [`references/itf/`](references/itf/README.md)

---

## Production Studio Web App (`web/`)

Built with Vite + React + TypeScript + Tailwind CSS and designed for static hosting on `*.hanzo.app`:

| View | Purpose | Hanzo Base Collection |
|---|---|---|
| **Season 1 Pipeline Board** | 16 episodes (White → Red Belt), Kanban + List switcher across 8 stages (`backlog` → `published`), visual belt progression bar, and strict **4 Mandatory Human Gates** enforcement | `pbm_episodes` |
| **Script & AI Studio** | Split Markdown editor & studio-formatted script preview (`[VISUAL]`, `[SFX]`, `[MUSIC]`, `[TEXT]`, kid-pace runtime estimator), preloaded with `EP001`, plus **Hanzo AI Draft Assistant** (`enso-auto`) grounded in verified ITF lore | `pbm_episodes` + Hanzo AI |
| **Decisions Hub (`D1–D10`)** | Interactive Phase 0 decision cards from `docs/flowering-warrior-knights-plan.md` (`D2` title, `D3` budget, `D4` ITF reviewer, `D5` cultural advisor, `D6` voices, `D7` cadence, `D8` secret, `D9` club, `D10` Gloom) | `pbm_decisions` |
| **ITF Lore & Safety Bible** | Searchable reference browser across Belts, Patterns, Tenets & Oath, Safety Lessons (`SD-01..SD-25`), and Cast profiles, with `[VERIFY]` filtering & inline editor | `pbm_lore` |
| **Budget & Ledger** | Episode cost & budget allocation tracking, spend by category/status, new entry logger, and RFC 4180 CSV export | `pbm_ledger` |

### Mandatory Human-Gate Enforcement

An episode **cannot** transition to `published` until all **4 Human Gates** are checked:
1. **Script Approval** (Randy + cultural/story check)
2. **ITF Instructor Sign-off** (qualified ITF reviewer `D4` for technique & `SD-XX` safety lesson)
3. **Kid Test** (Randy's observation notes; zero recordings or child data collected)
4. **Publish Approval** (Randy's written sign-off; YouTube Made for Kids + AI disclosure)

Revoking any gate on a `published` episode automatically returns it to `approved`.

---

## Hanzo IAM, Hanzo Base & Hanzo AI Integration

### 1. Hanzo IAM (OIDC PKCE)
- **Issuer:** `https://hanzo.ai`
- **Authorization Endpoint:** `https://hanzo.ai/v1/iam/oauth/authorize`
- **Token Endpoint:** `https://hanzo.ai/v1/iam/oauth/token`
- **Client ID:** `mvee85560-apps`
- **Redirect URI:** `${window.location.origin}/auth/callback`
- **Scope:** `openid profile email`

### 2. Provisioned Hanzo Base Collections (Same-Origin `/v1/base/collections/{name}/records`)
1. `pbm_episodes`: `code`, `title`, `belt`, `pattern`, `tenet`, `safety_lesson`, `stage`, `synopsis`, `script_md`, `gates` (JSON), `budget_cents`, `order_num`
2. `pbm_decisions`: `code`, `topic`, `options`, `recommendation`, `decision`, `status`, `decided_by`
3. `pbm_lore`: `slug`, `category`, `title`, `summary`, `body_md`, `verified`
4. `pbm_ledger`: `entry_date`, `episode_code`, `category`, `vendor`, `description`, `amount_cents`, `status`

### 3. Preview Mode & 1-Click Sync
- **Preview Mode:** Works immediately without signing in, preloaded with all 16 Season 1 episodes, `EP001` pilot script, `D1–D10`, ITF lore bible, and initial planned ledger (saved in browser `localStorage`).
- **Live Hanzo Base Sync:** Sign in via **Sign in with Hanzo IAM**, then click **Sync Season 1 to Hanzo Base** to idempotently push all missing Season 1 seed records into the 4 provisioned collections while preserving any existing live edits.

---

## Local Development & Verification

```bash
cd web
npm install

# Run local dev server
npm run dev

# Strict TypeScript check
npm run typecheck

# Run Vitest unit & render suite (human-gate enforcement, Base client, seed integrity, CSV ledger, IAM PKCE)
npm test

# Production build (emits dist/index.html, dist/auth/callback/index.html, dist/404.html)
npm run build
```

Static build outputs ready for `https://cssprod-pbm.hanzo.app`:
- `web/dist/index.html`
- `web/dist/auth/callback/index.html` (OIDC PKCE callback handler)
- `web/dist/404.html` (SPA deep-route fallback)

---

## Agentic Production Workflow (`.claude/`)

The `episode-producer` agent (`.claude/agents/episode-producer.md`) advances episodes through `.claude/skills/production-pipeline/SKILL.md`, using one focused skill per job:

| Area | Skills |
|---|---|
| Story and lore | `itf-lore`, `series-bible`, `storytelling`, `script-writing`, `self-defense-lessons` |
| Production | `art-direction`, `video-generation`, `voice-and-music`, `video-editing`, `episode-formats` |
| Release | `thumbnails-and-seo`, `social-media-management`, `brand-management` |
| Safety and rights | `child-safety-compliance`, `rights-and-licensing`, `content-qa` |
| Business | `analytics-and-growth`, `business-strategy`, `accounting` |
| System | `production-pipeline`, `ai-automation` |

All YouTube uploads are strictly **Made for Kids (MFK)**, zero child data is ever collected, and all lore facts come solely from `references/itf/` with unverified claims flagged `[VERIFY]`.
