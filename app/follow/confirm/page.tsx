import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "You're following this series",
  robots: { index: false },
};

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
        {ok ? "You're following this series" : "Link not valid"}
      </h1>
      <p className="mt-3 text-muted-foreground">
        {ok
          ? "We'll email you when a new part is added. Every email has an unsubscribe link."
          : "This confirmation link has already been used or isn't valid. If you still want updates, submit the follow form on the series page again."}
      </p>
      <p className="mt-8">
        <Link href="/" className="underline">
          Home
        </Link>
      </p>
    </main>
  );
}
