import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ProfileForm } from "@/components/Forms";
import { registerAction } from "@/app/actions";
import { getSession } from "@/lib/auth";
import { getT } from "@/lib/i18n-server";

export const metadata: Metadata = { title: "Register Free | ARGG Marriage Media" };

export default async function Register() {
  if (await getSession()) redirect("/dashboard");
  const { t } = await getT();
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-10">
      <h1 className="text-3xl font-bold text-rose-800">{t("registerTitle")}</h1>
      <p className="mt-1 text-stone-600">{t("registerSub")} <Link href="/login" className="text-rose-700 underline">{t("login")}</Link></p>
      <div className="mt-6"><ProfileForm action={registerAction} profile={null} mode="register" submitLabel={t("registerFree")} /></div>
    </main>
  );
}
