import type { Metadata } from "next";
import Link from "next/link";
import { LoginForm } from "@/components/LoginForm";
import { getT } from "@/lib/i18n-server";

export const metadata: Metadata = { title: "Login | ARGG Marriage Media", robots: { index: false } };

export default async function Login() {
  const { t, d } = await getT();
  return (
    <main className="mx-auto w-full max-w-md px-4 py-14">
      <div className="rounded-xl bg-white p-6 ring-1 ring-rose-100">
        <h1 className="mb-4 text-2xl font-bold text-rose-800">{t("memberLogin")}</h1>
        <LoginForm area="member" d={d} />
        <p className="mt-4 text-center text-sm text-stone-600">{t("newHere")} <Link href="/register" className="text-rose-700 underline">{t("registerLink")}</Link></p>
      </div>
    </main>
  );
}
