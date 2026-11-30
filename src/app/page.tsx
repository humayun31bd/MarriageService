const trust = [
  { t: "Every profile is interviewed", d: "Our staff verify identity and family background before any profile goes live." },
  { t: "Contact details are never public", d: "Phone and email are released only when both sides agree." },
  { t: "Photos are protected", d: "Watermarked, shown through short-lived private links, and only to people you allow." },
];

const steps = [
  "Create a free profile and set your partner preferences",
  "Book a short interview by phone, video or in person",
  "Get the verified badge and receive daily suggestions",
  "Show interest, chat after mutual acceptance, meet with family",
];

const plans = [
  { n: "Free", q: "3 suggestions a day", f: ["Profile listing", "Preference matching"] },
  { n: "Silver", q: "5 suggestions a day", f: ["Interview and verified badge", "Messaging"] },
  { n: "Gold", q: "10 suggestions a day", f: ["Priority matching", "2 contact releases"] },
  { n: "Premium assisted", q: "Personal service", f: ["Staff shortlist", "Meetings arranged for you"] },
];

export default function Home() {
  return (
    <main className="flex-1 bg-rose-50/40 text-stone-800">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <span className="text-xl font-semibold text-rose-700">ARGG Marriage Media</span>
        <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-medium text-amber-800">Opening soon</span>
      </header>

      <section className="mx-auto max-w-6xl px-6 py-16 text-center">
        <h1 className="text-4xl font-bold leading-tight sm:text-5xl">
          Trusted matchmaking, <span className="text-rose-700">verified by people</span>
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-lg text-stone-600">
          A marriage media center for families and working professionals. Every bride and groom is
          interviewed, and suggestions arrive every day based on what both sides want.
        </p>
        <p className="mt-3 text-stone-600">বিশ্বস্ত বিবাহ মিডিয়া · প্রতিটি প্রোফাইল সাক্ষাৎকারের মাধ্যমে যাচাইকৃত</p>
      </section>

      <section className="mx-auto grid max-w-6xl gap-6 px-6 sm:grid-cols-3">
        {trust.map((x) => (
          <div key={x.t} className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-rose-100">
            <h3 className="font-semibold text-rose-700">{x.t}</h3>
            <p className="mt-2 text-sm text-stone-600">{x.d}</p>
          </div>
        ))}
      </section>

      <section className="mx-auto max-w-4xl px-6 py-16">
        <h2 className="text-center text-2xl font-semibold">How it works</h2>
        <ol className="mt-8 space-y-4">
          {steps.map((s, i) => (
            <li key={s} className="flex items-start gap-4 rounded-xl bg-white p-4 ring-1 ring-rose-100">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-rose-700 text-sm font-bold text-white">{i + 1}</span>
              <span className="pt-1">{s}</span>
            </li>
          ))}
        </ol>
      </section>

      <section className="mx-auto max-w-6xl px-6 pb-20">
        <h2 className="text-center text-2xl font-semibold">Packages</h2>
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {plans.map((p) => (
            <div key={p.n} className="rounded-2xl bg-white p-6 ring-1 ring-rose-100">
              <h3 className="text-lg font-semibold">{p.n}</h3>
              <p className="mt-1 text-sm text-rose-700">{p.q}</p>
              <ul className="mt-4 space-y-1 text-sm text-stone-600">
                {p.f.map((f) => <li key={f}>✓ {f}</li>)}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <footer className="border-t border-rose-100 py-6 text-center text-sm text-stone-500">
        © {2026} ARGG · marriage.arggbd.com
      </footer>
    </main>
  );
}
