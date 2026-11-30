import "server-only";
import { cookies } from "next/headers";
import { makeT, type Lang } from "./i18n";

export async function getLang(): Promise<Lang> {
  return (await cookies()).get("lang")?.value === "bn" ? "bn" : "en";
}

export async function getT() {
  return makeT(await getLang());
}
