import type { Metadata } from "next";
import { SeriesForm } from "@/components/dashboard/series-form";

export const metadata: Metadata = { title: "New series" };

export default function NewSeriesPage() {
  return (
    <main className="space-y-6">
      <h1 className="text-2xl font-semibold">New series</h1>
      <SeriesForm />
    </main>
  );
}
