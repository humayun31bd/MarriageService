import type { Metadata } from "next";
import Link from "next/link";
import { LoginForm } from "@/components/LoginForm";

export const metadata: Metadata = { title: "Login | ARGG Marriage Media" };

export default function Login() {
  return (
    <main className="mx-auto w-full max-w-md px-4 py-14">
      <div className="rounded-xl bg-white p-6 ring-1 ring-rose-100">
        <h1 className="mb-4 text-2xl font-bold text-rose-800">Member Login</h1>
        <LoginForm area="member" />
        <p className="mt-4 text-center text-sm text-stone-600">New here? <Link href="/register" className="text-rose-700 underline">Register free</Link></p>
      </div>
    </main>
  );
}
