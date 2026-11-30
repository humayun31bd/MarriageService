import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SignJWT, jwtVerify } from "jose";
import { hash, verify } from "@node-rs/argon2";
import { one } from "./db";

export type Role = "super_admin" | "admin" | "staff" | "member";
export type Session = { uid: number; role: Role; name: string };

const COOKIE = "ms_session";
const key = () => new TextEncoder().encode(process.env.AUTH_SECRET || "dev-secret");

export const hashPassword = (p: string) => hash(p);
export const checkPassword = (h: string, p: string) => verify(h, p).catch(() => false);

export async function createSession(s: Session) {
  const token = await new SignJWT(s).setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime("7d").sign(key());
  (await cookies()).set(COOKIE, token, {
    httpOnly: true, sameSite: "lax", path: "/", maxAge: 7 * 86400,
    secure: process.env.NODE_ENV === "production",
  });
}

export async function destroySession() {
  (await cookies()).delete(COOKIE);
}

export async function getSession(): Promise<Session | null> {
  const t = (await cookies()).get(COOKIE)?.value;
  if (!t) return null;
  try {
    const { payload } = await jwtVerify(t, key());
    const s = payload as unknown as Session;
    const u = await one<{ active: boolean; role: Role }>("select active, role from users where id=$1", [s.uid]);
    if (!u?.active) return null;
    return { ...s, role: u.role };
  } catch {
    return null;
  }
}

export const isStaff = (s: Session | null) => !!s && ["super_admin", "admin", "staff"].includes(s.role);

export async function requireStaff() {
  const s = await getSession();
  if (!isStaff(s)) redirect("/admin/login");
  return s!;
}

export async function requireMember() {
  const s = await getSession();
  if (!s) redirect("/login");
  return s;
}
