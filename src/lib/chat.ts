import "server-only";
import { one, q } from "./db";

export const TEMPLATES = [
  "Assalamu alaikum / Hello. I saw your profile and I am interested to know more.",
  "Thank you for accepting. Could you tell me a little about your family?",
  "What are your plans after marriage (living place, work)?",
  "What qualities are most important to you in a life partner?",
  "My family would like to talk with your family. Is that okay?",
  "Thank you. I will discuss with my family and get back to you.",
];

/** Free text unlocks once both sides have sent at least one message. */
export async function freeTextUnlocked(conversationId: number) {
  const r = await one<{ n: string }>("select count(distinct sender_profile) n from messages where conversation_id=$1 and body not like '[Office]%'", [conversationId]);
  return Number(r?.n ?? 0) >= 2;
}

const PATTERNS: RegExp[] = [
  /(?:\+?88)?0?1[3-9](?:[\s-]?\d){8}/g,                                     // BD mobile numbers
  /(?:\+?\d[\d\s().-]{7,}\d)/g,                                              // other phone numbers
  /[০-৯]{6,}/g,                                                              // Bangla digit runs
  /\b[\w.+-]+@[\w-]+\.[\w.]+\b/g,                                            // emails
  /\b(?:https?:\/\/|www\.)\S+/gi,                                            // links
  /\b[\w-]+\.(?:com|net|org|me|io|bd|co|info|link|ly)\b\S*/gi,               // bare domains
  /\b(?:facebook|fb|messenger|whats\s*app|wa\.me|imo|viber|telegram|instagram|snapchat|tiktok|skype)\b[^\s]*/gi,
];

/** Hide contact details and links until the media center releases contacts. */
export function maskContacts(body: string) {
  let masked = false;
  let out = body;
  for (const re of PATTERNS) {
    out = out.replace(re, () => { masked = true; return "[hidden]"; });
  }
  return { body: out, masked };
}

export async function getConversationFor(conversationId: number, profileId: number) {
  return one<{ id: number; profile_a: number; profile_b: number; state: string; contact_released: boolean }>(
    "select * from conversations where id=$1 and (profile_a=$2 or profile_b=$2)", [conversationId, profileId]);
}

export async function openConversation(a: number, b: number) {
  const [x, y] = a < b ? [a, b] : [b, a];
  const r = await one<{ id: number }>(
    "insert into conversations(profile_a, profile_b) values ($1,$2) on conflict (profile_a, profile_b) do update set state = case when conversations.state='closed' then 'open' else conversations.state end returning id", [x, y]);
  return r!.id;
}

export async function isBlocked(a: number, b: number) {
  return !!(await one("select 1 from blocks where (blocker_profile=$1 and blocked_profile=$2) or (blocker_profile=$2 and blocked_profile=$1)", [a, b]));
}

export async function unreadCount(profileId: number) {
  const r = await one<{ n: string }>(
    `select count(*) n from messages m join conversations c on c.id = m.conversation_id
     where (c.profile_a=$1 or c.profile_b=$1) and m.sender_profile <> $1 and m.read_at is null`, [profileId]);
  return Number(r?.n ?? 0);
}

export async function pendingInterestCount(profileId: number) {
  const r = await one<{ n: string }>("select count(*) n from interests where to_profile=$1 and action='interested' and status='pending'", [profileId]);
  return Number(r?.n ?? 0);
}

export async function touchActive(profileId: number) {
  await q("update profiles set last_active_at = now() where id=$1 and last_active_at < now() - interval '10 minutes'", [profileId]);
}
