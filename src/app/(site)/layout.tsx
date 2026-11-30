import { SiteHeader, SiteFooter } from "@/components/SiteChrome";
import { one } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const demo = await one<{ c: string }>("select count(*) c from profiles where is_demo").catch(() => ({ c: "0" }));
  return (
    <>
      <SiteHeader />
      {Number(demo?.c) > 0 && (
        <div className="bg-amber-100 px-4 py-1.5 text-center text-xs text-amber-900">Preview site: profiles shown are sample data while we onboard real members.</div>
      )}
      <div className="flex flex-1 flex-col bg-rose-50/40">{children}</div>
      <SiteFooter />
    </>
  );
}
