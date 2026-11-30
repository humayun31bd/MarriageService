"use client";
import { inquiryAction } from "@/app/actions";
import { SimpleForm } from "@/components/Forms";

const inp = "w-full rounded-md border border-stone-300 px-3 py-2 text-sm focus:border-rose-500 focus:outline-none";

export function InquiryForm({ code, withMessage }: { code?: string; withMessage?: boolean }) {
  return (
    <SimpleForm action={inquiryAction} submit={code ? "Request contact" : "Send message"}>
      {code && <input type="hidden" name="profile_code" value={code} />}
      <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      <input name="name" required placeholder="Your name" className={inp} />
      <input name="phone" required placeholder="Phone (01XXXXXXXXX)" className={inp} />
      <input name="email" type="email" placeholder="Email (optional)" className={inp} />
      {withMessage && <textarea name="message" rows={4} placeholder="Your message" className={inp} />}
    </SimpleForm>
  );
}
