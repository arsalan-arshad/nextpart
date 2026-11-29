import type { Metadata } from "next";
import { ContactLine } from "@/components/contact-line";
import { brand, githubUrl } from "@/src/config/brand";

export const metadata: Metadata = { title: "Terms" };

const H2 = "mt-8 text-xl font-semibold";

export default function TermsPage() {
  return (
    <article className="space-y-3 leading-relaxed">
      <h1 className="text-3xl font-semibold">Terms</h1>
      <p className="text-sm text-muted-foreground">Last updated 29 November 2026.</p>

      <h2 className={H2}>Using {brand.name}</h2>
      <ul className="list-disc space-y-2 pl-6">
        <li>Only add links to videos you made or have the right to share.</li>
        <li>
          Don&apos;t use the service for anything illegal, for spam, to impersonate someone, or to
          point viewers to harmful or deceptive content.
        </li>
        <li>
          <strong>No adult content.</strong> Nudity, sexual content, and soft or hard porn are
          prohibited, in links, titles, descriptions and covers. This includes pointing viewers to
          such content elsewhere.
        </li>
        <li>You are responsible for the titles, covers and descriptions you enter.</li>
        <li>
          Anyone can report a series or account from its public page. We review reports and may hide
          a series or suspend an account without notice. Repeat or serious breaches mean a permanent
          ban.
        </li>
      </ul>

      <h2 className={H2}>What we are not</h2>
      <p>
        {brand.name} is an independent project. It is not affiliated with, endorsed by or sponsored
        by Instagram, Meta, TikTok or YouTube. Videos are watched on those platforms and are
        governed by their terms.
      </p>

      <h2 className={H2}>As is</h2>
      <p>
        The service is free and provided as is, without promises about uptime, features or that
        links will keep working. It is in early development and may change or stop. To the extent
        the law allows, we are not liable for losses from using it.
      </p>

      <h2 className={H2}>Open source</h2>
      <p>
        The software is open source under the {brand.licence} licence. The source is on{" "}
        <a href={githubUrl()} rel="noopener noreferrer" className="underline underline-offset-4">
          GitHub
        </a>
        . The licence covers the code, not your content.
      </p>

      <h2 className={H2}>Privacy and contact</h2>
      <p>
        See the{" "}
        <a href="/privacy" className="underline underline-offset-4">
          privacy page
        </a>{" "}
        for how data is handled. Questions: <ContactLine />.
      </p>
    </article>
  );
}
