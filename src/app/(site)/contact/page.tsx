import type { Metadata } from "next";
import { InquiryForm } from "@/components/InquiryForm";

export const metadata: Metadata = { title: "Contact | ARGG Marriage Media" };

export default function Contact() {
  return (
    <main className="mx-auto grid w-full max-w-5xl gap-8 px-4 py-12 md:grid-cols-2">
      <section>
        <h1 className="text-3xl font-bold text-rose-800">Contact Us</h1>
        <p className="mt-3 text-stone-600">Call us, visit our office, or leave a message and we will call you back.</p>
        <dl className="mt-6 space-y-3 text-sm">
          <div><dt className="font-semibold">Office</dt><dd>ARGG Marriage Media, Dhaka, Bangladesh</dd></div>
          <div><dt className="font-semibold">Hotline</dt><dd><a href="tel:+8801700000000" className="text-rose-700">+880 1700-000000</a></dd></div>
          <div><dt className="font-semibold">Email</dt><dd><a href="mailto:marriage@arggbd.com" className="text-rose-700">marriage@arggbd.com</a></dd></div>
          <div><dt className="font-semibold">Hours</dt><dd>Saturday to Thursday, 10am to 8pm</dd></div>
        </dl>
      </section>
      <section className="rounded-xl bg-white p-6 ring-1 ring-rose-100">
        <h2 className="mb-4 font-semibold text-rose-800">Send us a message</h2>
        <InquiryForm withMessage />
      </section>
    </main>
  );
}
