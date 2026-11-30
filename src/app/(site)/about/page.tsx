import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "About Us | ARGG Marriage Media" };

export default function About() {
  return (
    <main>
      <section className="bg-gradient-to-br from-rose-800 to-pink-600 py-14 text-center text-white">
        <h1 className="text-3xl font-bold sm:text-4xl">About ARGG Marriage Media</h1>
        <p className="mx-auto mt-3 max-w-2xl px-4 text-rose-100">A marriage media built on trust, privacy and personal care.</p>
      </section>
      <section className="mx-auto max-w-4xl space-y-6 px-4 py-12 text-stone-700">
        <p>
          ARGG Marriage Media is a service of ARGG Bangladesh. We help brides, grooms and their families across Bangladesh and the
          Bangladeshi diaspora find a suitable life partner. We combine the care of a traditional ghotok with modern tools: a searchable
          database of verified profiles, private photo sharing, and staff who personally know every member.
        </p>
        <div className="grid gap-5 sm:grid-cols-3">
          {[
            ["Interviewed profiles", "Every member is interviewed by phone, video or at our office. We check identity, age and marital status before a profile goes live."],
            ["Privacy first", "Names, phone numbers and emails are never shown publicly. Photos are visible only to signed-in members."],
            ["Family centred", "Parents and guardians can register on behalf of their children. Our office connects families only when both sides agree."],
          ].map(([t, d]) => (
            <div key={t} className="rounded-xl bg-white p-5 ring-1 ring-rose-100">
              <h3 className="font-semibold text-rose-800">{t}</h3>
              <p className="mt-2 text-sm">{d}</p>
            </div>
          ))}
        </div>
        <h2 className="pt-4 text-2xl font-bold text-stone-800">Our mission</h2>
        <p>
          To make finding a life partner safe, respectful and efficient for every Bangladeshi family, so that fewer introductions are wasted
          and more marriages begin with honesty and mutual understanding.
        </p>
        <h2 className="pt-4 text-2xl font-bold text-stone-800">What we offer</h2>
        <ul className="list-inside list-disc space-y-1">
          <li>Free registration and profile listing</li>
          <li>Search by age, religion, district, profession, education, height and more</li>
          <li>Personal interviews and a verified badge</li>
          <li>Matchmaker support for busy professionals and families living abroad (NRB)</li>
          <li>Premium assisted service where our staff shortlist and arrange meetings</li>
        </ul>
        <h2 className="pt-4 text-2xl font-bold text-stone-800">Our office</h2>
        <p>ARGG Marriage Media, Dhaka, Bangladesh. Open Saturday to Thursday, 10am to 8pm. Hotline +880 1700-000000.</p>
        <div className="flex gap-3 pt-2">
          <Link href="/register" className="rounded-md bg-rose-700 px-5 py-2.5 font-semibold text-white hover:bg-rose-800">Register Free</Link>
          <Link href="/contact" className="rounded-md px-5 py-2.5 font-semibold text-rose-800 ring-1 ring-rose-300 hover:bg-rose-50">Contact Us</Link>
        </div>
      </section>
    </main>
  );
}
