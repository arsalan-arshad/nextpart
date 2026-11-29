import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { adminConfigured } from "@/src/server/admin-auth";

export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  if (!adminConfigured()) notFound();
  return <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">{children}</div>;
}
