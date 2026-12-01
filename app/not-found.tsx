import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false },
};

/** Shown for every unknown URL, including series and profile links that don't exist (or were unpublished). */
export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-dvh max-w-3xl flex-col px-5 py-6 sm:px-6 sm:py-8">
      <SiteHeader signedIn={false} />
      <main className="flex flex-1 flex-col items-start justify-center py-12">
        <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
          This page isn&apos;t here
        </h1>
        <p className="mt-3 max-w-prose text-muted-foreground">
          The link may be mistyped, or the creator may have unpublished or deleted this series. Ask
          them for a fresh link, or head back to NextPart.
        </p>
        <Link href="/" className={`${buttonVariants()} mt-6`}>
          Go to NextPart home
        </Link>
      </main>
      <SiteFooter />
    </div>
  );
}
