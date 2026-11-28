import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/src/server/auth";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  // Protected stub: no sign-in provider is enabled until the data-model/dashboard prompts.
  const session = await auth();
  if (!session) redirect("/login");

  return (
    <main className="mx-auto max-w-2xl px-6 py-10">
      <h1 className="text-3xl font-semibold">Dashboard</h1>
      <p className="mt-2 text-muted-foreground">Coming soon.</p>
    </main>
  );
}
