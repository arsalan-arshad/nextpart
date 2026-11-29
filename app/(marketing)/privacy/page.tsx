import type { Metadata } from "next";
import { ContactLine } from "@/components/contact-line";

export const metadata: Metadata = { title: "Privacy" };

const H2 = "mt-8 text-xl font-semibold";

export default function PrivacyPage() {
  return (
    <article className="space-y-3 leading-relaxed">
      <h1 className="text-3xl font-semibold">Privacy</h1>
      <p className="text-sm text-muted-foreground">Last updated 29 November 2026.</p>

      <h2 className={H2}>If you watch a series (no account)</h2>
      <ul className="list-disc space-y-2 pl-6">
        <li>You never need an account to view a series page.</li>
        <li>
          Where you left off is saved only in your own browser (local storage). It is never sent to
          us. Clearing your site data resets it.
        </li>
        <li>
          We set one first-party cookie called <code>np_vid</code>: a random identifier that is not
          linked to your name or email. It lasts up to a year and lets creators see anonymous
          totals, such as how many different visitors viewed or clicked a part. It is not used for
          advertising or sold.
        </li>
        <li>
          We count at most one page view per visitor per series per day, and each click on a part.
          For a page view we may keep the site you came from (such as Instagram, or our short link
          or QR code) and your approximate country and city. The place is worked out from your
          network address at the moment of the visit, and only the place is kept: we do not store
          IP addresses, email addresses or browser details in our database. (Our hosting provider
          may keep ordinary server logs, which we do not copy into the app.)
        </li>
        <li>Creators see totals for their own series only. They do not see who you are.</li>
      </ul>

      <h2 className={H2}>If you follow a series by email</h2>
      <ul className="list-disc space-y-2 pl-6">
        <li>
          We store your email address, the series, and when you confirmed or unsubscribed. Nothing
          is sent until you click the confirmation link in the first email.
        </li>
        <li>
          We use it only to ask you to confirm and to email you when a new part is added to that
          series. Every email has an unsubscribe link that works without logging in.
        </li>
        <li>
          We never sell or share the list. Creators see only a count of followers, not addresses.
          Emails are sent through our email provider, Resend.
        </li>
        <li>You can unsubscribe at any time; the legal basis is your consent.</li>
      </ul>

      <h2 className={H2}>If you are a creator</h2>
      <ul className="list-disc space-y-2 pl-6">
        <li>You sign in with your email address using a one-time link. There are no passwords.</li>
        <li>
          When you sign in we keep the time and your approximate country and city (not your IP
          address). Only the site owner can see this, to spot misuse of accounts. It is deleted with
          your account.
        </li>
        <li>
          We store your email, your handle, and the series and links you add. We only ever store
          links that you paste. We do not scrape Instagram, TikTok or YouTube.
        </li>
        <li>
          Deleting a series deletes its parts, followers and statistics. To delete your whole
          account, contact us.
        </li>
      </ul>

      <h2 className={H2}>If you report a series or account</h2>
      <p>
        We store your report (the reason and any note) and the optional email address you give, only
        to review the report and reply if you asked. We do not store your IP address. Reports are
        read by the site owner and kept until the review is over.
      </p>

      <h2 className={H2}>Product analytics on this website</h2>
      <p>
        On the landing, sign-in and creator pages (never on public series pages) the site owner may
        use PostHog to see how the app is used. It sets no cookies, records no sessions, and
        respects Do Not Track.
      </p>

      <p className="text-sm text-muted-foreground">
        Approximate places use IP geolocation data by{" "}
        <a href="https://db-ip.com" className="underline">
          DB-IP
        </a>
        .
      </p>

      <h2 className={H2}>Deletion and questions</h2>
      <p>
        To have your data removed or to ask a question, use the unsubscribe link in any email, or
        contact us via <ContactLine />.
      </p>
    </article>
  );
}
