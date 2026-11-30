import Link from "next/link";
import { LoginForm } from "@/components/LoginForm";

export const dynamic = "force-dynamic";

export default function AdminLogin() {
  return (
    <main className="flex flex-1 items-center justify-center bg-stone-100 px-4 py-20">
      <div className="w-full max-w-sm rounded-xl bg-white p-6 shadow ring-1 ring-stone-200">
        <h1 className="text-xl font-bold text-stone-800">Admin Panel</h1>
        <p className="mb-4 text-sm text-stone-500">ARGG Marriage Media staff login</p>
        <LoginForm area="admin" />
        <Link href="/" className="mt-4 block text-center text-sm text-stone-500 hover:underline">← Back to website</Link>
      </div>
    </main>
  );
}
