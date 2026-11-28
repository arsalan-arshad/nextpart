export default async function SeriesPage({
  params,
}: {
  params: Promise<{ handle: string; slug: string }>;
}) {
  const { handle, slug } = await params;
  return (
    <main className="mx-auto max-w-2xl px-6 py-10">
      <h1 className="text-2xl font-semibold">
        @{handle} / {slug}
      </h1>
      <p className="mt-2 text-muted-foreground">Coming soon.</p>
    </main>
  );
}
