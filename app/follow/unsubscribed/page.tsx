import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "You've been unsubscribed", robots: { index: false } };

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { status } = await searchParams;
  const ok = status === "ok";
  return (
    <main className="mx-auto max-w-md px-6 py-16 text-center">
      <h1 className="text-2xl font-semibold">
        {ok ? "You've been unsubscribed" : "Link not valid"}
      </h1>
      <p className="mt-3 text-muted-foreground">
        {ok
          ? "You won't get any more emails about this series."
          : "This unsubscribe link isn't valid. Use the link from the most recent email you received, or reply to that email and we'll remove you."}
      </p>
      <p className="mt-8">
        <Link href="/" className="underline">
          Home
        </Link>
      </p>
    </main>
  );
}
