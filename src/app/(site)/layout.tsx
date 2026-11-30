import { SiteHeader, SiteFooter } from "@/components/SiteChrome";
import { one } from "@/lib/db";
import { getT } from "@/lib/i18n-server";

export const dynamic = "force-dynamic";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [demo, { t }] = await Promise.all([one<{ c: string }>("select count(*) c from profiles where is_demo").catch(() => ({ c: "0" })), getT()]);
  return (
    <>
      <SiteHeader />
      {Number(demo?.c) > 0 && <div className="bg-amber-100 px-4 py-1.5 text-center text-xs text-amber-900">{t("preview")}</div>}
      <div className="flex flex-1 flex-col bg-rose-50/40">{children}</div>
      <SiteFooter />
    </>
  );
}
