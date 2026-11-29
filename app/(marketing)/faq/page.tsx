import type { Metadata } from "next";
import { JsonLd } from "@/src/lib/jsonld";
import { appOrigin, brand } from "@/src/config/brand";
import { FAQ } from "@/src/config/faq";

export const metadata: Metadata = {
  title: "FAQ: an Instagram Series alternative for any creator",
  description:
    "Answers about NextPart: ordered pages for multi-part Reels, TikToks and Shorts, what happened to Link a Reel, privacy, email alerts and cost.",
  alternates: { canonical: "/faq" },
};

export default function FaqPage() {
  return (
    <article className="space-y-6">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          url: `${appOrigin()}/faq`,
          mainEntity: FAQ.map((f) => ({
            "@type": "Question",
            name: f.q,
            acceptedAnswer: { "@type": "Answer", text: f.a },
          })),
        }}
      />
      <h1 className="text-3xl font-semibold">Frequently asked questions</h1>
      <p className="text-muted-foreground">
        About {brand.name}, the free page that keeps multi-part videos in order.
      </p>
      <dl className="space-y-6">
        {FAQ.map((f) => (
          <div key={f.q}>
            <dt className="text-lg font-medium">{f.q}</dt>
            <dd className="mt-1 text-muted-foreground">{f.a}</dd>
          </div>
        ))}
      </dl>
    </article>
  );
}
