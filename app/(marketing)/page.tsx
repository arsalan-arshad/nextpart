import { brand } from "@/src/config/brand";

export default function HomePage() {
  return (
    <section className="pt-16">
      <h1 className="text-4xl font-semibold tracking-tight">{brand.name}</h1>
      <p className="mt-3 text-lg text-muted-foreground">{brand.tagline}</p>
      <p className="mt-8 text-sm">Coming soon.</p>
    </section>
  );
}
