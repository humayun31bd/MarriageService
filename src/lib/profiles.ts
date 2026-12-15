import "server-only";
import { q, one } from "./db";

export type ProfileRow = {
  id: number; code: string; gender: "male" | "female"; full_name: string; dob: Date; height_cm: number | null;
  marital_status: string; religion: string; district: string | null; country: string; education: string | null;
  profession: string | null; income_range: string | null; family_type: string | null; father_occupation: string | null;
  siblings: string | null; about: string | null; partner_expectation: string | null; posted_by: string;
  contact_phone: string | null; contact_email: string | null; photo_key: string | null; status: string;
  featured: boolean; is_demo: boolean; views: number; created_at: Date; user_id: number | null; age: number;
};

/** Unclaimed (staff-entered) Bangladeshi profiles have free public photos. */
export const freePhotos = (p: { user_id: number | null; country: string | null; status: string }) => !p.user_id && p.country === "Bangladesh" && p.status === "verified";

export type SearchParams = Record<string, string | string[] | undefined>;
const s = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export const PAGE_SIZE = 24;

export function buildFilter(sp: SearchParams, opts: { publicOnly: boolean }) {
  const where: string[] = [];
  const params: unknown[] = [];
  const add = (sql: string, v: unknown) => { params.push(v); where.push(sql.replace("?", `$${params.length}`)); };
  if (opts.publicOnly) where.push("status = 'verified'");
  else if (s(sp.status)) add("status = ?", s(sp.status));
  const lf = s(sp.lf);
  if (lf === "bride") where.push("gender = 'female'");
  if (lf === "groom") where.push("gender = 'male'");
  if (s(sp.religion)) add("religion = ?", s(sp.religion));
  if (s(sp.marital)) add("marital_status = ?", s(sp.marital));
  if (s(sp.district)) add("district = ?", s(sp.district));
  if (s(sp.country)) add("country = ?", s(sp.country));
  if (s(sp.profession)) add("profession = ?", s(sp.profession));
  if (s(sp.education)) add("education = ?", s(sp.education));
  const amin = parseInt(s(sp.amin)), amax = parseInt(s(sp.amax));
  if (amin) add("dob <= (current_date - make_interval(years => ?))", amin);
  if (amax) add("dob > (current_date - make_interval(years => ?))", amax + 1);
  const hmin = parseInt(s(sp.hmin)), hmax = parseInt(s(sp.hmax));
  if (hmin) add("height_cm >= ?", hmin);
  if (hmax) add("height_cm <= ?", hmax);
  const kw = s(sp.q).trim();
  if (kw) {
    params.push(`%${kw}%`);
    const n = params.length;
    where.push(opts.publicOnly ? `(code ilike $${n} or about ilike $${n} or profession ilike $${n})` : `(code ilike $${n} or full_name ilike $${n} or contact_phone ilike $${n} or contact_email ilike $${n})`);
  }
  return { where: where.length ? `where ${where.join(" and ")}` : "", params };
}

const ORDERS: Record<string, string> = {
  new: "featured desc, created_at desc",
  age_asc: "dob desc",
  age_desc: "dob asc",
  popular: "views desc",
};

export async function searchProfiles(sp: SearchParams, opts: { publicOnly: boolean; pageSize?: number }) {
  const { where, params } = buildFilter(sp, opts);
  const size = opts.pageSize ?? PAGE_SIZE;
  const page = Math.max(1, parseInt(s(sp.page)) || 1);
  const order = ORDERS[s(sp.sort)] ?? ORDERS.new;
  const total = Number((await one<{ c: string }>(`select count(*) c from profiles ${where}`, params))!.c);
  const rows = await q<ProfileRow>(
    `select *, date_part('year', age(dob))::int as age from profiles ${where} order by ${order} limit ${size} offset ${(page - 1) * size}`,
    params);
  return { rows, total, page, pages: Math.max(1, Math.ceil(total / size)) };
}

export async function getProfileByCode(code: string) {
  return one<ProfileRow>("select *, date_part('year', age(dob))::int as age from profiles where code=$1", [code]);
}

export function heightLabel(cm: number | null) {
  if (!cm) return "-";
  const inch = Math.round(cm / 2.54);
  return `${Math.floor(inch / 12)} ft ${inch % 12} in`;
}

export const HEIGHT_OPTIONS = Array.from({ length: 31 }, (_, i) => 140 + i * 2).map((cm) => ({ cm, label: heightLabel(cm) }));

export function newCode() {
  return String(Date.now()) ;
}
