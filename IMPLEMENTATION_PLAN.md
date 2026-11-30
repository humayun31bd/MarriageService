# MarriageService - Implementation Plan

Source spec: `Marriage Media Platform.md`. Stack decision: **Next.js (App Router, TypeScript) + PostgreSQL** only.
The spec's Angular back office and separate Node API are folded into one Next.js app to cut team size and duplication.

## 1. Architecture

| Layer | Choice | Notes |
| --- | --- | --- |
| Web app | Next.js 15+ App Router, TypeScript, Tailwind, shadcn/ui | Route groups: `(public)`, `(member)`, `(staff)`, `(admin)`, `(super)` |
| API | Next.js Route Handlers under `/api/v1/*` + Server Actions | REST shape from spec kept so a mobile app can reuse it |
| DB | PostgreSQL 16+ with `pgvector`, `pgcrypto`, `citext` | RLS by `media_center_id` |
| ORM / migrations | Drizzle ORM + drizzle-kit (SQL-first, good for RLS + pgvector) | Raw SQL migrations for RLS policies |
| Auth | Auth.js (credentials + OTP) or custom JWT; Argon2id hashing | Short access token + rotating refresh token cookie |
| Validation | Zod shared between forms and API | |
| Jobs / queue | `pg-boss` (queue in Postgres, no Redis needed) | Nightly rescoring, daily batch release, notifications |
| Worker | Separate Node process `worker/` in same repo | Runs pg-boss handlers + cron |
| Realtime chat | Socket.IO server in worker process (or Postgres LISTEN/NOTIFY + SSE) | Start with SSE, upgrade if needed |
| Photos | S3-compatible private bucket (MinIO locally) | Signed URLs (5 min), watermark via `sharp` on derive |
| Photo embeddings | Python microservice (FastAPI + CLIP/InsightFace) called by worker, or `@xenova/transformers` CLIP in Node | 512-d vector into pgvector |
| i18n | `next-intl`, Bangla + English | |
| Notifications | Email (Resend/SMTP), SMS gateway (local BD provider), in-app | |
| Payments | bKash / SSLCommerz + card | Phase 7 |
| Testing | Vitest (unit), Playwright (e2e) | |

```mermaid
flowchart LR
  M[Member / Guardian browser] --> N[Next.js app]
  S[Staff / Admin browser] --> N
  N --> PG[(PostgreSQL + pgvector)]
  N --> OBJ[(Object storage)]
  W[Worker: pg-boss jobs, scheduler, chat] --> PG
  W --> OBJ
  W --> E[Embedding service]
  W --> NT[Email / SMS]
```

## 2. Repo layout

```
MarriageService/
  src/app/(public)        landing, SEO city pages, pricing, success stories
  src/app/(member)        dashboard, profile, photos, preferences, suggestions, interests, chat
  src/app/(staff)         interview calendar, interview form, photo approval, reports queue
  src/app/(admin)         staff, plans, suggestion rules, overrides, KPIs
  src/app/(super)         media centers, billing, audit log
  src/app/api/v1/...      REST handlers
  src/db/schema.ts        Drizzle schema
  src/db/migrations/      SQL incl. RLS policies
  src/lib/auth, rbac, storage, matching, i18n
  worker/                 jobs: rescore, batch-release, notify, embed
  tests/
```

## 3. Database (PostgreSQL)

All tables from the spec, plus these additions:
- `consents` (user_id, kind: photo|ai|guardian, granted_at, revoked_at)
- `guardian_links` (guardian_user_id, profile_id, consent_id)
- `interview_slots` (staff_id, starts_at, mode, capacity)
- `photo_visibility` column on profiles (all_verified | mutual | staff_approved)
- `reports`, `blocks`
- `suggestion_rules_history` (for rollback)
- `notifications`, `refresh_tokens`
- Encrypted columns (`national_id_enc`, `income_enc`) using pgcrypto with key from env.

RLS: every table has `media_center_id`; app sets `SET LOCAL app.media_center_id` per request transaction; policy `USING (media_center_id = current_setting('app.media_center_id')::uuid)`. Super admin uses a bypass role.

Indexes: `profiles(media_center_id, status, gender)`, `match_scores(profile_a, mutual_score desc)`, HNSW on `profile_photos.embedding`.

## 4. Matching engine

1. **Hard filter (SQL):** age range, marital status, religion (if hard), lifestyle hard prefs, both directions, status = verified, not blocked.
2. **Preference fit:** weighted sum of soft prefs, each 0..1, weight 0..10, normalized.
3. **Photo interest:** cosine similarity between candidate embedding and member taste vector (avg of liked embeddings). Off without consent; weight moves to preference fit.
4. **Behavior:** view/shortlist/reply signals.
5. **Interview score:** normalized avg of 1..5 areas.
6. `P(a->b)` = weighted combo with admin weights; `S = sqrt(P(a->b) * P(b->a))`.
7. Store in `match_scores` with a generated reason string.
8. Never use gender/religion/ethnicity/skin tone/disability as model features, only as member-stated filters.

**Daily batch job** (per center at release time): filter cooldown/already-suggested, sort by S, apply verified boost, fill quota, swap explore share, enforce weekly exposure cap, apply pause rule, apply manual pins, insert `suggestions`, enqueue notifications.

## 5. Delivery phases

| # | Phase | Deliverables | Done when |
| --- | --- | --- | --- |
| 0 | Setup (wk 1) | Next.js scaffold, Drizzle, local Postgres + pgvector, MinIO, lint/test/CI, env config | `npm run dev` + migrations run |
| 1 | Foundation (wk 1-3) | Schema + RLS, auth (register/login/refresh, OTP), roles/RBAC middleware, layout shells per role, i18n, audit log helper | Each role logs in to its area; RLS test passes |
| 2 | Profiles and photos (wk 4-6) | Multi-step profile form, status machine, photo upload (3-6, 5MB, type check), approval queue, signed URLs + watermark, visibility setting, preferences editor, guardian mode + consent | Member completes profile to pending interview |
| 3 | Interviews (wk 7-8) | Slot management, booking, structured 5-area form + scores + private notes, approve/reject/follow-up, verified badge, reject reason + reapply | Approved profile goes live |
| 4 | Matching v1 (wk 9-11) | Rule-based scoring, hard filters, match_scores job, batch release job, admin rules editor with history/rollback, pins/hides/overrides | Daily batch delivered per plan quota |
| 5 | Interest and chat (wk 12-14) | Suggestion list with sort/filter, Interested/Shortlist/Skip, inbox, accept/decline, chat with templates then free text, masking of phones/links, block/report/freeze, offline email/SMS | Two members chat after mutual interest |
| 6 | AI photo interest (wk 15-17) | Onboarding 20-photo rating, embedding service, taste vector, photo signal, mutual score, A/B flag vs v1 | Mutual interest rate measurable per variant |
| 7 | Launch (wk 18-20) | Plans + payments (bKash/SSLCommerz), contact release as paid step, SEO city pages, KPI dashboard, data export/delete, rate limits/captcha, backups, pilot center | Pilot center live |

## 6. Security checklist
- Argon2id, rate limits (sign-up, interest, messaging), Turnstile/hCaptcha.
- Contact fields never serialized to other members until `contact_release` exists.
- Interview notes and ID only in staff queries.
- Staff can only read reported threads (enforced in query + RLS).
- Audit log on interview results, overrides, rule changes.
- Daily backups, monthly restore test.

## 7. Immediate next steps
1. Enable `vector` extension in local Postgres (`CREATE EXTENSION vector;` needs pgvector installed for PG 18 on Windows).
2. Create DB `marriage_service`, set `DATABASE_URL` in `.env.local`.
3. Write Drizzle schema for Phase 1 tables and first migration.
4. Build auth + role layouts.
