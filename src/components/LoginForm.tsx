"use client";
import { loginAction } from "@/app/actions";
import { SimpleForm } from "@/components/Forms";

const inp = "w-full rounded-md border border-stone-300 px-3 py-2 text-sm focus:border-rose-500 focus:outline-none";

export function LoginForm({ area }: { area: "member" | "admin" }) {
  return (
    <SimpleForm action={loginAction} submit="Login">
      <input type="hidden" name="area" value={area} />
      <label className="block text-sm"><span className="mb-1 block font-medium">Email</span><input name="email" type="email" required className={inp} /></label>
      <label className="block text-sm"><span className="mb-1 block font-medium">Password</span><input name="password" type="password" required className={inp} /></label>
    </SimpleForm>
  );
}
