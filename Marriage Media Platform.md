# Marriage Media Platform — Product, Technical & Marketing Document

Nov 27, 2026 · @humayun kabir

## Overview

This platform lets a marriage media center manage bride and groom profiles, interview members, and use AI to suggest compatible matches, so staff work in one system instead of paper files and phone calls.

**Goals**

- Keep every bride and groom profile in one verified, searchable place.
- Build trust with a staff interview before a profile goes live.
- Use stated preferences and photo interest to suggest matches automatically.
- Let the administrator control which suggestions are sent, in what order and how often.
- Give media centers a product they can sell to families as a paid service.

**Assumptions**

- "Mary's media" is read as a marriage media center (matchmaking agency).
- Members are the bride, the groom, or a guardian acting for them.
- AI only suggests. Staff and members make every decision.
- The site works on mobile and supports the local language plus English.

## Users and roles

Six roles use the system. Members and guardians use the public Next.js portal; staff and administrators use the Angular back office.

| Role | Who | Main actions |
| --- | --- | --- |
| Member | Bride or groom | Create profile, upload photos, set preferences, react to suggestions, message matches |
| Guardian | Parent or relative | Same as member, on the member's behalf, with consent recorded |
| Interviewer | Media center staff | Book and run interviews, score the member, approve or reject the profile |
| Media center admin | Owner or manager | Manage staff, plans, payments, reports, manual matches |
| AI administrator | Specialist or senior staff | Set suggestion sequence, frequency, quotas and score weights |
| Super admin | Platform owner | Manage all media centers, billing, system settings, audit logs |

## Bride and groom profiles

A profile is the core record. It stays hidden until the interview is passed, then it is visible to suitable members only.

| Section | Fields |
| --- | --- |
| Basics | Name (shown as first name or ID), gender, date of birth, height, marital status, religion, language |
| Education and work | Degree, institution, profession, employer type, income range (private) |
| Family | Parents' occupation, siblings, family type, home district, family expectations |
| Lifestyle | Diet, smoking, hobbies, living plan after marriage |
| About me | Short bio in the member's own words |
| Contact | Phone and email, hidden until the media center releases them |
| Status | Draft, pending interview, verified, paused, matched, closed |

**Photo upload**

- 3 to 6 photos per member, JPEG, PNG or WebP, up to 5 MB each; the first is the main photo.
- The main photo must show the member's face clearly. Staff or an automated check approve every photo before it is visible.
- Members choose who sees photos: everyone verified, only mutual interest, or only after staff approval.
- Photos are stored in private storage and shown through short-lived signed links with a watermark.

**Verification**

- National ID or birth certificate is checked by staff during the interview and never shown to other members.
- A verified badge appears only after the interview is approved.

## Interview sessions

Every member is interviewed before activation. This is the media center's main trust feature and the source of the best matching data.

1. Member registers and completes the profile. Status becomes pending interview.
2. Staff offer slots; the member books by phone, video or in person.
3. The interviewer fills a structured form during the session (below).
4. The interviewer scores each area from 1 to 5 and adds private notes.
5. Staff approve, reject, or request follow-up. Approved profiles get the verified badge and go live.
6. Interview answers are saved as confirmed preferences and passed to the AI.

| Interview area | What staff record |
| --- | --- |
| Identity | ID matches profile, age and marital status confirmed |
| Family background | Family type, guardian involvement, expectations |
| Partner expectations | Must-haves, deal-breakers, flexibility |
| Communication | Clarity, seriousness, comfort speaking |
| Risk check | Inconsistencies, pressure from family, red flags |

**Rules**

- Interview notes are visible to staff only, never to other members.
- A rejected member sees a reason and can re-apply after correcting the profile.
- Every interview is logged with the interviewer, date and outcome for audit.

## Preferences

Each member states what they want in a partner. Hard preferences filter people out; soft preferences only raise or lower the match score by a weight the member sets from 0 to 10.

| Preference | Type | Hard or soft |
| --- | --- | --- |
| Age range | Min and max | Hard |
| Marital status accepted | Multiple choice | Hard |
| Religion and community | Choice | Hard, member decides |
| Height range | Min and max | Soft |
| Education level | Minimum level | Soft |
| Profession type | Multiple choice | Soft |
| Location | District, city or abroad | Soft |
| Family type and size | Choice | Soft |
| Lifestyle (diet, smoking) | Choice | Hard or soft, member decides |
| Photo taste | Learned from reactions | Soft, set by AI |

- Staff review preferences in the interview and mark them confirmed.
- Members can edit preferences at any time; the AI re-scores within 24 hours.

## AI matching and suggestions

The AI ranks candidates for each member and predicts whether both sides would be interested. It uses four signals, combined into one score that the AI administrator can re-weight.

| Signal | What it measures | Default weight |
| --- | --- | --- |
| Preference fit | How well the candidate meets the member's hard and soft preferences | 50% |
| Photo interest | How close the candidate's photos are to photos the member liked before | 30% |
| Behavior | Profiles viewed, shortlisted, skipped, replied to | 10% |
| Interview score | Staff rating, used as a trust boost | 10% |

**Photo-based interest**

- At sign-up the member rates about 20 sample profile photos (like or skip). Later reactions keep teaching the model.
- A face and appearance embedding is computed per photo and stored in PostgreSQL with pgvector. The member's taste is the average of the photos they liked.
- Photo interest for a candidate is the similarity between the candidate's embedding and that taste vector.
- Members must opt in. Without opt-in, the photo signal is switched off and its weight moves to preference fit.

**Mutual interest**

A suggestion is only useful if both people would say yes. The AI scores each direction and combines them.

```latex
S(a,b)=\sqrt{P(a\to b)\cdot P(b\to a)}
```

A pair with a high score on one side and a low score on the other is ranked below a pair that is moderately good on both.

**Safeguards**

- Gender, religion, ethnicity, skin tone and disability are never model inputs; only stated preferences and the member's own reactions are used.
- Every suggestion carries a short reason, for example "matches age, education and location".
- Staff can pin, hide or override any suggestion, and every override is logged.
- Scores are recomputed nightly and when a profile or preference changes.

## Suggestion sequence and frequency

The AI administrator decides what each member receives and when. The AI proposes; these rules release it. All values below are starting defaults to tune.

| Setting | What it controls | Default |
| --- | --- | --- |
| Daily quota by plan | Suggestions sent per member per day | Free 3, Silver 5, Gold 10 |
| Release time | When the daily batch is sent | Once a day, 9:00 local |
| Sequence order | Order inside the batch | Best score first |
| Explore share | Share of the batch from new or lower-ranked profiles | 20% |
| Verified boost | Extra score for interview-approved profiles | +10% |
| Cooldown | Days before a skipped profile can reappear | 30 days |
| Exposure cap | Times one profile can be suggested per week | 15 |
| Pause rule | Stop suggestions to members with many unanswered ones | After 10 unanswered |
| Manual pin | Staff force a specific suggestion to the top | Off |

**How a batch is built**

1. A scheduled job runs per media center at the release time.
2. For each member it removes anyone failing a hard preference, in cooldown, or already suggested.
3. It sorts the rest by mutual score, fills the quota in the set order, and swaps in the explore share.
4. It applies exposure caps so popular profiles are not shown to everyone.
5. It sends the batch by app notification, email or SMS and records it for reporting.

Rules are saved per media center and per plan, with a change history so any change can be rolled back.

## Sorting, shortlist and messaging

Members work through suggestions in a simple list and can sort it, then message only people who also showed interest.

**Sorting and filters**

- Sort by match score, newest, verified first, nearest location, or recently active.
- Filter by age, education, profession, district, and photo visibility.
- Each card shows the main photo, key facts, the match reason, and three buttons: Interested, Shortlist, Skip.

**Interest and messaging flow**

1. A member taps Interested. The other member sees the interest in their inbox.
2. If the other member accepts, a private chat opens. If they decline, nothing is shown to the sender except "not available".
3. The first messages use short templates, then free text is unlocked.
4. Contact details are released by the media center only after both sides agree, as a paid step.

**Message rules**

- Text only at first; photos and links are blocked in chat.
- Phone numbers and social links typed in chat are masked until contact release.
- Any member can block or report; reports go to staff and the thread is frozen for review.
- Staff can read reported threads only. Unreported chats are private.
- Messages arrive in real time and also as email or SMS when the member is offline.

## System architecture

&#91;embedded content: system architecture · 2 front ends, 1 API, 3 services, 2 stores\]

The AI worker reads photos from storage and writes scores to PostgreSQL; the scheduler turns those scores into daily batches under the administrator's rules.

**Why this stack**

- **PostgreSQL:** relational data for profiles and chat, pgvector for photo similarity, row-level security for multiple media centers, and scheduled jobs in one database.
- **Next.js:** server-rendered public pages and member portal, good for search ranking and fast mobile loading.
- **Angular:** structured forms, tables and role screens suit the staff back office and the admin rule editor.
- **API:** a single Node.js service (REST plus WebSocket) shared by both front ends; the same design works with .NET if the team prefers it.
- **Deployment:** containers behind a load balancer, managed PostgreSQL with daily backups, object storage for photos, and a queue for AI and notification jobs.

## Database schema (PostgreSQL)

Every table carries `media_center_id` so one deployment can serve many media centers. The pgvector extension stores photo embeddings.

| Table | Purpose | Key columns |
| --- | --- | --- |
| media\_centers | Each agency using the platform | id, name, plan, settings |
| users | Login accounts for all roles | id, media\_center\_id, role, email, phone, password\_hash |
| profiles | Bride or groom record | id, user\_id, gender, dob, religion, education, profession, district, bio, status |
| profile\_photos | Uploaded photos | id, profile\_id, storage\_key, is\_main, status, embedding (vector) |
| preferences | Partner preferences | id, profile\_id, field, value, is\_hard, weight (0-10) |
| interviews | Interview sessions | id, profile\_id, interviewer\_id, scheduled\_at, mode, outcome, notes |
| interview\_scores | Score per area | id, interview\_id, area, score (1-5) |
| photo\_reactions | Like or skip on photos | id, profile\_id, photo\_id, reaction, created\_at |
| match\_scores | AI score per pair | profile\_a, profile\_b, pref\_score, photo\_score, mutual\_score, computed\_at |
| suggestion\_rules | Admin sequence and frequency | id, media\_center\_id, plan, quota, release\_time, order\_mode, explore\_pct, cooldown\_days |
| suggestions | Suggestions actually sent | id, profile\_id, candidate\_id, batch\_date, position, reason, state |
| interests | Interested, shortlist, skip actions | id, from\_profile, to\_profile, action, created\_at |
| conversations | Chat opened after mutual interest | id, profile\_a, profile\_b, state |
| messages | Chat messages | id, conversation\_id, sender\_id, body, flagged, sent\_at |
| subscriptions | Paid plans and contact releases | id, user\_id, plan, starts\_at, ends\_at, payment\_ref |
| audit\_log | Who changed what | id, actor\_id, action, entity, before, after, at |

**Relationships**

- One user has one profile; one profile has many photos, preferences and interviews.
- A suggestion links two profiles; an interest can follow a suggestion or a search.
- A conversation exists only when both profiles have an accepted interest.
- Row-level security filters every query by `media_center_id`.

## API, security and privacy

Marriage data is highly personal, so privacy and consent are design requirements, not extras.

**Main API groups (REST, JSON)**

| Group | Examples |
| --- | --- |
| Auth | POST /auth/register, /auth/login, /auth/refresh |
| Profile | GET and PUT /profiles/me, POST /profiles/me/photos |
| Preferences | GET and PUT /profiles/me/preferences |
| Interviews | GET /interviews/slots, POST /interviews/book, POST /interviews/{id}/result |
| Suggestions | GET /suggestions/today, POST /suggestions/{id}/react |
| Interests | POST /interests, GET /interests/received, POST /interests/{id}/accept |
| Chat | GET /conversations, POST /conversations/{id}/messages (plus WebSocket) |
| Admin | GET and PUT /admin/suggestion-rules, GET /admin/reports, POST /admin/override |

**Security and privacy**

- Role-based access plus row-level security by media center; short-lived access tokens with refresh tokens.
- Photos in private object storage, served by signed links that expire in minutes, with a watermark.
- Passwords hashed with Argon2; sensitive fields (ID numbers, income) encrypted at rest.
- Explicit consent recorded for photo use, AI scoring and guardian access; members can export or delete their data.
- Rate limits and bot checks on sign-up, messaging and interest actions to stop scams and scraping.
- Audit log for every interview result, override and rule change.
- Backups daily, restore tested monthly.

## Marketing plan: how media centers sell the service

The media center sells trust and effort saved: verified profiles, a personal interview, and suggestions sent to you every day. Families pay for fewer wasted introductions, not for access to a list.

**Target customers**

- Parents and guardians searching for a bride or groom for their child.
- Working young adults with no time for introductions through relatives.
- Members living abroad who need a trusted local intermediary.

**Service packages (example tiers; set prices for the local market)**

| Package | What the family gets | Suggested role |
| --- | --- | --- |
| Free listing | Profile, 3 suggestions a day, no contact release | Lead capture |
| Silver | Interview and verified badge, 5 suggestions a day, messaging | Main volume plan |
| Gold | 10 suggestions a day, priority in matching, 2 contact releases | Upsell |
| Premium assisted | Staff shortlists and arranges meetings personally | High-margin service |
| Success fee | Payment on engagement or marriage | Trust offer for new customers |

**Sales funnel**

1. Awareness: Facebook and Instagram posts, local video clips, referrals from past families.
2. Interest: free profile sign-up on the Next.js site, with a sample of verified profiles.
3. Interview: free 20-minute interview call that doubles as the sales conversation.
4. Purchase: choose a package, pay by mobile banking or card, get the verified badge.
5. Retention: daily suggestions, monthly check-in call, renewal offer before the plan ends.
6. Referral: discount for each referred family and a success-story page with consent.

**Channels**

- Social media ads targeted by city and age of the parent or member.
- Search pages built in Next.js for local searches like "marriage media in \[city\]".
- Partnerships with community groups, mosques or temples, wedding photographers and event planners.
- WhatsApp and SMS follow-up from staff using the back office.
- Offline: banners, leaflets and a staffed desk at wedding fairs.

**Trust messages to repeat**

- Every profile is interviewed.
- Contact details are never public.
- Photos are protected and shared only with permission.

**KPIs, reviewed monthly**

| Metric | Why it matters |
| --- | --- |
| Sign-ups per channel | Which channel is worth the budget |
| Interview completion rate | Quality of the funnel |
| Free to paid conversion | Sales effectiveness |
| Mutual interest rate on suggestions | Quality of the AI |
| Engagements per 100 members | Real outcome families pay for |
| Renewal rate | Retention |

## Roadmap, team and risks

**Delivery phases**

1. Foundation (weeks 1-4): PostgreSQL schema, auth, roles, Angular back-office shell, Next.js public site.
2. Profiles and photos (weeks 5-8): profile forms, photo upload and approval, preferences.
3. Interviews (weeks 9-11): scheduling, interview form, scoring, verified badge.
4. Matching v1 (weeks 12-15): rule-based scoring, hard filters, suggestion batches, admin rule screen.
5. Interest and chat (weeks 16-18): sorting, shortlist, interest flow, messaging, reports.
6. AI photo interest (weeks 19-22): embeddings, taste model, mutual score, A/B test against v1.
7. Launch (weeks 23-26): payments, marketing site, pilot with one media center, then roll out.

Week counts are estimates for a team of about five and should be confirmed after a detailed breakdown.

**Suggested team**

- Backend and data engineer for PostgreSQL, API and scheduler.
- Next.js developer for the public site and member portal.
- Angular developer for the staff and admin back office.
- Machine learning engineer (part-time) for embeddings and scoring.
- Designer and QA, plus one staff person from the media center as product owner.

**Main risks**

| Risk | Mitigation |
| --- | --- |
| Fake profiles or scams | Mandatory interview, ID check, report tools, rate limits |
| Photo misuse | Watermark, signed links, visibility controls, no downloads |
| Biased AI | No protected traits as inputs, explanations, staff override, regular review |
| Too few profiles at launch | Start with one city and the center's existing client list |
| Staff overload from interviews | Scheduling tool, group time slots, interview templates |
