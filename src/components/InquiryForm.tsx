"use client";
import { inquiryAction } from "@/app/actions";
import { SimpleForm } from "@/components/Forms";

const inp = "w-full rounded-md border border-stone-300 px-3 py-2 text-sm focus:border-rose-500 focus:outline-none";

export type InquiryLabels = { submit: string; name: string; phone: string; email: string; message: string };

export function InquiryForm({ code, withMessage, L }: { code?: string; withMessage?: boolean; L: InquiryLabels }) {
  return (
    <SimpleForm action={inquiryAction} submit={L.submit}>
      {code && <input type="hidden" name="profile_code" value={code} />}
      <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      <input name="name" required placeholder={L.name} className={inp} />
      <input name="phone" required placeholder={L.phone} className={inp} />
      <input name="email" type="email" placeholder={L.email} className={inp} />
      {withMessage && <textarea name="message" rows={4} placeholder={L.message} className={inp} />}
    </SimpleForm>
  );
}
