import type { Metadata } from "next";
import { InquiryForm } from "@/components/InquiryForm";
import { getT } from "@/lib/i18n-server";

export const metadata: Metadata = { title: "Contact | ARGG Marriage Media" };

export default async function Contact() {
  const { t } = await getT();
  return (
    <main className="mx-auto grid w-full max-w-5xl gap-8 px-4 py-12 md:grid-cols-2">
      <section>
        <h1 className="text-3xl font-bold text-rose-800">{t("contactTitle")}</h1>
        <p className="mt-3 text-stone-600">{t("contactSub")}</p>
        <dl className="mt-6 space-y-3 text-sm">
          <div><dt className="font-semibold">{t("office")}</dt><dd>{t("officeAddr")}</dd></div>
          <div><dt className="font-semibold">{t("hotline")}</dt><dd><a href="tel:+8801700000000" className="text-rose-700">+880 1700-000000</a></dd></div>
          <div><dt className="font-semibold">{t("email")}</dt><dd><a href="mailto:marriage@arggbd.com" className="text-rose-700">marriage@arggbd.com</a></dd></div>
          <div><dt className="font-semibold">{t("hoursLabel")}</dt><dd>{t("hours")}</dd></div>
        </dl>
      </section>
      <section className="rounded-xl bg-white p-6 ring-1 ring-rose-100">
        <h2 className="mb-4 font-semibold text-rose-800">{t("sendUs")}</h2>
        <InquiryForm withMessage L={{ submit: t("sendMessage"), name: t("yourName"), phone: t("phonePh"), email: t("emailOpt"), message: t("yourMessage") }} />
      </section>
    </main>
  );
}
