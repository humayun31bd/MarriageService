import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ProfileForm } from "@/components/Forms";
import { registerAction } from "@/app/actions";
import { getSession } from "@/lib/auth";

export const metadata: Metadata = { title: "Register Free | ARGG Marriage Media" };

export default async function Register() {
  if (await getSession()) redirect("/dashboard");
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-10">
      <h1 className="text-3xl font-bold text-rose-800">Register Free</h1>
      <p className="mt-1 text-stone-600">Create a bride or groom profile. After registration our staff will call you to arrange a short interview. Already registered? <Link href="/login" className="text-rose-700 underline">Login</Link></p>
      <div className="mt-6"><ProfileForm action={registerAction} profile={null} mode="register" submitLabel="Create my profile" /></div>
    </main>
  );
}
