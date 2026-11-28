import { notFound } from "next/navigation";
import { getPublishedSeries } from "@/src/server/series-repository";

// Drafts and unknown slugs are a plain 404. The full public page ships in M2.
export const dynamic = "force-dynamic";

export default async function SeriesPage({
  params,
}: {
  params: Promise<{ handle: string; slug: string }>;
}) {
  const { handle, slug } = await params;
  const data = await getPublishedSeries(decodeURIComponent(handle), slug);
  if (!data) notFound();
  return (
    <main className="mx-auto max-w-2xl px-6 py-10">
      <h1 className="text-2xl font-semibold">{data.title}</h1>
      <ol className="mt-6 space-y-2">
        {data.parts.map((part) => (
          <li key={part.id}>
            <a href={part.url} rel="noopener noreferrer" className="underline">
              Part {part.position}
              {part.title ? `: ${part.title}` : ""}
            </a>
          </li>
        ))}
      </ol>
    </main>
  );
}
