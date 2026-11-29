import { SiteFooter } from "@/components/site-footer";

export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto flex min-h-dvh max-w-3xl flex-col px-5 py-8 sm:px-6 sm:py-10">
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </div>
  );
}
