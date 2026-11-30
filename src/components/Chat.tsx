"use client";
import { useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { sendMessageAction, reportAction } from "@/app/member-actions";
import { Notice } from "@/components/Forms";

/** Refreshes the server-rendered thread every few seconds while the tab is visible. */
export function LiveRefresh({ every = 6000 }: { every?: number }) {
  const router = useRouter();
  useEffect(() => {
    const t = setInterval(() => { if (document.visibilityState === "visible") router.refresh(); }, every);
    return () => clearInterval(t);
  }, [router, every]);
  return null;
}

export function Composer({ conversationId, templates, freeText, disabled }: { conversationId: number; templates: string[]; freeText: boolean; disabled?: string }) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [state, run, pending] = useActionState(async (s: Parameters<typeof sendMessageAction>[0], f: FormData) => {
    const r = await sendMessageAction(s, f);
    if (!r?.error) { formRef.current?.reset(); router.refresh(); }
    return r;
  }, undefined);
  if (disabled) return <p className="rounded-md bg-stone-100 p-3 text-sm text-stone-600">{disabled}</p>;
  return (
    <div className="space-y-2">
      <Notice state={state?.ok || state?.error ? state : undefined} />
      <div className="flex flex-wrap gap-1.5">
        {templates.map((t, i) => (
          <form key={i} action={run}>
            <input type="hidden" name="conversation_id" value={conversationId} /><input type="hidden" name="template" value={i} />
            <button disabled={pending} className="rounded-full bg-rose-50 px-3 py-1 text-left text-xs text-rose-800 ring-1 ring-rose-200 hover:bg-rose-100">{t}</button>
          </form>
        ))}
      </div>
      {freeText ? (
        <form ref={formRef} action={run} className="flex gap-2">
          <input type="hidden" name="conversation_id" value={conversationId} />
          <input name="body" maxLength={1000} autoComplete="off" placeholder="Write a respectful message..." className="flex-1 rounded-md border border-stone-300 px-3 py-2 text-sm" />
          <button disabled={pending} className="rounded-md bg-rose-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">Send</button>
        </form>
      ) : <p className="text-xs text-stone-500">Choose a message above to start. Free typing unlocks after you both reply.</p>}
    </div>
  );
}

export function ReportBox({ profileId, conversationId }: { profileId: number; conversationId: number }) {
  const [open, setOpen] = useState(false);
  const [state, run, pending] = useActionState(reportAction, undefined);
  if (!open) return <button onClick={() => setOpen(true)} className="text-stone-600 underline">Report</button>;
  return (
    <form action={run} className="mt-2 w-full space-y-2 rounded-md bg-red-50 p-3 ring-1 ring-red-200">
      <Notice state={state} />
      <input type="hidden" name="profile_id" value={profileId} /><input type="hidden" name="conversation_id" value={conversationId} />
      <textarea name="reason" required minLength={5} placeholder="What happened? (asking for money, abuse, fake profile...)" className="w-full rounded-md border border-stone-300 p-2 text-sm" />
      <button disabled={pending} className="rounded-md bg-red-700 px-3 py-1.5 text-sm font-semibold text-white">Send report</button>
    </form>
  );
}
