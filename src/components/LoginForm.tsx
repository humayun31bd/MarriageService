"use client";
import { useActionState, useState } from "react";
import Link from "next/link";
import { loginAction, requestOtpAction, verifyOtpLoginAction, resetPasswordAction, type FormState } from "@/app/actions";
import { SimpleForm, Notice } from "@/components/Forms";
import type { Dict } from "@/lib/i18n";

const inp = "w-full rounded-md border border-stone-300 px-3 py-2 text-sm focus:border-rose-500 focus:outline-none";
const btn = "w-full rounded-md bg-rose-700 px-4 py-2.5 font-semibold text-white hover:bg-rose-800 disabled:opacity-60";

export function LoginForm({ area, d }: { area: "member" | "admin"; d?: Dict }) {
  const [tab, setTab] = useState<"pw" | "otp">("pw");
  const L = (k: keyof Dict, fb: string) => d?.[k] ?? fb;
  return (
    <div className="space-y-4">
      {area === "member" && (
        <div className="grid grid-cols-2 overflow-hidden rounded-md text-sm ring-1 ring-rose-200">
          <button type="button" onClick={() => setTab("pw")} className={`px-2 py-2 ${tab === "pw" ? "bg-rose-700 text-white" : "bg-white"}`}>{L("withPassword", "Email or phone + password")}</button>
          <button type="button" onClick={() => setTab("otp")} className={`px-2 py-2 ${tab === "otp" ? "bg-rose-700 text-white" : "bg-white"}`}>{L("withOtp", "Phone + SMS code")}</button>
        </div>
      )}
      {tab === "pw" ? (
        <SimpleForm action={loginAction} submit={L("login", "Login")}>
          <input type="hidden" name="area" value={area} />
          <label className="block text-sm"><span className="mb-1 block font-medium">{L("emailOrPhone", "Email or phone")}</span><input name="email" required autoComplete="username" className={inp} /></label>
          <label className="block text-sm"><span className="mb-1 block font-medium">{L("password", "Password")}</span><input name="password" type="password" required autoComplete="current-password" className={inp} /></label>
        </SimpleForm>
      ) : (
        <OtpFlow purpose="login" d={d} />
      )}
      {area === "member" && <p className="text-right text-sm"><Link href="/forgot" className="text-rose-700 underline">{L("forgot", "Forgot password?")}</Link></p>}
    </div>
  );
}

export function OtpFlow({ purpose, d }: { purpose: "login" | "reset"; d?: Dict }) {
  const L = (k: keyof Dict, fb: string) => d?.[k] ?? fb;
  const [sent, send, sending] = useActionState(requestOtpAction, undefined);
  const [verified, verify, verifying] = useActionState<FormState, FormData>(purpose === "login" ? verifyOtpLoginAction : resetPasswordAction, undefined);
  const phone = verified?.phone ?? sent?.phone;
  if (verified?.step === "done") {
    return (
      <div className="space-y-3">
        <Notice state={verified} />
        <Link href="/login" className={`${btn} block text-center`}>{L("login", "Login")}</Link>
      </div>
    );
  }
  if (sent?.step !== "code" && verified?.step !== "code") {
    return (
      <form action={send} className="space-y-3">
        <Notice state={sent} />
        <input type="hidden" name="purpose" value={purpose} />
        <label className="block text-sm"><span className="mb-1 block font-medium">{L("phone", "Mobile number")}</span><input name="phone" required inputMode="tel" placeholder="01XXXXXXXXX" className={inp} /></label>
        <button disabled={sending} className={btn}>{sending ? "..." : L("sendCode", "Send code")}</button>
      </form>
    );
  }
  return (
    <form action={verify} className="space-y-3">
      <Notice state={verified ?? { ok: L("codeSent", "Code sent.") }} />
      <input type="hidden" name="phone" value={phone} />
      <p className="text-sm text-stone-600">{phone}</p>
      <label className="block text-sm"><span className="mb-1 block font-medium">{L("code", "6-digit code")}</span><input name="code" required inputMode="numeric" maxLength={6} autoComplete="one-time-code" className={`${inp} tracking-[0.4em]`} /></label>
      {purpose === "reset" && <label className="block text-sm"><span className="mb-1 block font-medium">{L("newPassword", "New password")}</span><input name="password" type="password" minLength={8} required className={inp} /></label>}
      <button disabled={verifying} className={btn}>{verifying ? "..." : purpose === "login" ? L("verifyLogin", "Verify & login") : L("resetBtn", "Reset password")}</button>
    </form>
  );
}
