import type { Metadata } from "next";
import { OtpFlow } from "@/components/LoginForm";
import { getT } from "@/lib/i18n-server";

export const metadata: Metadata = { title: "Reset password | ARGG Marriage Media", robots: { index: false } };

export default async function Forgot() {
  const { t, d } = await getT();
  return (
    <main className="mx-auto w-full max-w-md px-4 py-14">
      <div className="rounded-xl bg-white p-6 ring-1 ring-rose-100">
        <h1 className="text-2xl font-bold text-rose-800">{t("resetTitle")}</h1>
        <p className="mb-4 text-sm text-stone-600">{t("resetSub")}</p>
        <OtpFlow purpose="reset" d={d} />
      </div>
    </main>
  );
}
