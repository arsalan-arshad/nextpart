import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { auth } from "@/src/server/auth";

export const dynamic = "force-dynamic";

export default async function MarketingLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  return (
    <div className="mx-auto flex min-h-dvh max-w-3xl flex-col px-5 py-6 sm:px-6 sm:py-8">
      <SiteHeader signedIn={Boolean(session?.user)} />
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </div>
  );
}
