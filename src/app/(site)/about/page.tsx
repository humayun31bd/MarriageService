import type { Metadata } from "next";
import Link from "next/link";
import { getT } from "@/lib/i18n-server";

export const metadata: Metadata = { title: "About Us | ARGG Marriage Media" };

const C = {
  en: {
    sub: "A marriage media built on trust, privacy and personal care.",
    intro: "ARGG Marriage Media is a service of ARGG Bangladesh. We help brides, grooms and their families across Bangladesh and the Bangladeshi diaspora find a suitable life partner. We combine the care of a traditional ghotok with modern tools: a searchable database of verified profiles, private photo sharing, and staff who personally know every member.",
    cards: [
      ["Interviewed profiles", "Every member is interviewed by phone, video or at our office. We check identity, age and marital status before a profile goes live."],
      ["Privacy first", "Names, phone numbers and emails are never shown publicly. Photos are visible only to signed-in members."],
      ["Family centred", "Parents and guardians can register on behalf of their children. Our office connects families only when both sides agree."],
    ],
    missionT: "Our mission",
    mission: "To make finding a life partner safe, respectful and efficient for every Bangladeshi family, so that fewer introductions are wasted and more marriages begin with honesty and mutual understanding.",
    offerT: "What we offer",
    offer: ["Free registration and profile listing", "Search by age, religion, district, profession, education, height and more", "Personal interviews and a verified badge", "Matchmaker support for busy professionals and families living abroad (NRB)", "Premium assisted service where our staff shortlist and arrange meetings"],
    officeT: "Our office",
    office: "ARGG Marriage Media, Dhaka, Bangladesh. Open Saturday to Thursday, 10am to 8pm. Hotline +880 1700-000000.",
  },
  bn: {
    sub: "বিশ্বাস, গোপনীয়তা ও আন্তরিক সেবার উপর গড়া একটি ম্যারেজ মিডিয়া।",
    intro: "এআরজিজি ম্যারেজ মিডিয়া এআরজিজি বাংলাদেশের একটি সেবা। আমরা দেশ ও প্রবাসের পাত্র-পাত্রী ও তাদের পরিবারকে উপযুক্ত জীবনসঙ্গী খুঁজে পেতে সাহায্য করি। ঐতিহ্যবাহী ঘটকের আন্তরিকতার সাথে যুক্ত করেছি আধুনিক প্রযুক্তি: যাচাইকৃত প্রোফাইলের খোঁজযোগ্য ডেটাবেস, নিরাপদ ছবি শেয়ারিং, এবং এমন স্টাফ যারা প্রতিটি সদস্যকে ব্যক্তিগতভাবে চেনেন।",
    cards: [
      ["সাক্ষাৎকারে যাচাইকৃত", "প্রতিটি সদস্যের ফোন, ভিডিও বা অফিসে সাক্ষাৎকার নেওয়া হয়। প্রোফাইল প্রকাশের আগে পরিচয়, বয়স ও বৈবাহিক অবস্থা যাচাই করা হয়।"],
      ["গোপনীয়তা সবার আগে", "নাম, ফোন নম্বর ও ইমেইল কখনো প্রকাশ্যে দেখানো হয় না। ছবি শুধু লগইন করা সদস্যরা দেখতে পান।"],
      ["পরিবারকেন্দ্রিক", "বাবা-মা ও অভিভাবক সন্তানের পক্ষে রেজিস্টার করতে পারেন। উভয় পক্ষ রাজি হলেই আমাদের অফিস দুই পরিবারকে যুক্ত করে।"],
    ],
    missionT: "আমাদের লক্ষ্য",
    mission: "প্রতিটি বাংলাদেশি পরিবারের জন্য জীবনসঙ্গী খোঁজাকে নিরাপদ, সম্মানজনক ও সহজ করা, যাতে কম পরিচয় বৃথা যায় এবং আরও বেশি বিয়ে শুরু হয় সততা ও পারস্পরিক বোঝাপড়া দিয়ে।",
    offerT: "আমাদের সেবা",
    offer: ["ফ্রি রেজিস্ট্রেশন ও প্রোফাইল লিস্টিং", "বয়স, ধর্ম, জেলা, পেশা, শিক্ষা, উচ্চতা ও আরও অনেক কিছু দিয়ে খোঁজা", "ব্যক্তিগত সাক্ষাৎকার ও যাচাইকৃত ব্যাজ", "ব্যস্ত পেশাজীবী ও প্রবাসী পরিবারের জন্য ম্যাচমেকার সহায়তা", "প্রিমিয়াম সেবা: আমাদের স্টাফ বাছাই করে সাক্ষাতের ব্যবস্থা করেন"],
    officeT: "আমাদের অফিস",
    office: "এআরজিজি ম্যারেজ মিডিয়া, ঢাকা, বাংলাদেশ। শনি থেকে বৃহস্পতি, সকাল ১০টা থেকে রাত ৮টা। হটলাইন +৮৮০ ১৭০০-০০০০০০।",
  },
};

export default async function About() {
  const { t, lang } = await getT();
  const c = C[lang];
  return (
    <main>
      <section className="bg-gradient-to-br from-rose-800 to-pink-600 py-14 text-center text-white">
        <h1 className="text-3xl font-bold sm:text-4xl">{t("aboutTitle")}</h1>
        <p className="mx-auto mt-3 max-w-2xl px-4 text-rose-100">{c.sub}</p>
      </section>
      <section className="mx-auto max-w-4xl space-y-6 px-4 py-12 text-stone-700">
        <p>{c.intro}</p>
        <div className="grid gap-5 sm:grid-cols-3">
          {c.cards.map(([ti, d]) => (
            <div key={ti} className="rounded-xl bg-white p-5 ring-1 ring-rose-100">
              <h3 className="font-semibold text-rose-800">{ti}</h3>
              <p className="mt-2 text-sm">{d}</p>
            </div>
          ))}
        </div>
        <h2 className="pt-4 text-2xl font-bold text-stone-800">{c.missionT}</h2>
        <p>{c.mission}</p>
        <h2 className="pt-4 text-2xl font-bold text-stone-800">{c.offerT}</h2>
        <ul className="list-inside list-disc space-y-1">{c.offer.map((o) => <li key={o}>{o}</li>)}</ul>
        <h2 className="pt-4 text-2xl font-bold text-stone-800">{c.officeT}</h2>
        <p>{c.office}</p>
        <div className="flex gap-3 pt-2">
          <Link href="/register" className="rounded-md bg-rose-700 px-5 py-2.5 font-semibold text-white hover:bg-rose-800">{t("registerFree")}</Link>
          <Link href="/contact" className="rounded-md px-5 py-2.5 font-semibold text-rose-800 ring-1 ring-rose-300 hover:bg-rose-50">{t("contactTitle")}</Link>
        </div>
      </section>
    </main>
  );
}
