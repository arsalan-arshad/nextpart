import type { Metadata } from "next";

export const metadata: Metadata = { title: "Privacy" };

export default function PrivacyPage() {
  return (
    <article className="space-y-4">
      <h1 className="text-3xl font-semibold">Privacy</h1>
      <p className="rounded-md border border-border bg-muted p-3 text-sm">
        Draft. This text describes how the app is designed to work and has not been reviewed for
        legal sufficiency. It will be completed and checked before launch.
      </p>
      <h2 className="text-xl font-semibold">What we do not do</h2>
      <ul className="list-disc space-y-1 pl-6">
        <li>Viewers do not need an account.</li>
        <li>We do not store raw IP addresses in our database.</li>
        <li>We do not sell or share email addresses.</li>
      </ul>
      <h2 className="text-xl font-semibold">What is stored</h2>
      <ul className="list-disc space-y-1 pl-6">
        <li>
          Where you left off in a series is saved only in your own browser (localStorage). We do not
          keep a copy on our servers.
        </li>
        <li>Creators sign in with their email address using a one-time link; no passwords.</li>
        <li>
          If you follow a series, we store your email address, the series, and when you confirmed or
          unsubscribed. We use it only to ask you to confirm and to email you when a new part is
          added to that series. Nothing is sent until you click the confirmation link. Every email
          has an unsubscribe link that works without logging in. We never sell or share the list,
          and creators see only follower counts, not addresses. To have your address removed, use
          the unsubscribe link or contact the site owner.
        </li>
        <li>
          Page views and part clicks are counted with an anonymous cookie (a random id that does not
          identify a person). We keep at most one page view per visitor per series per day, and
          store the page you came from only as a web address without its query string. Creators see
          totals only.
        </li>
        <li>
          Where you left off in a series is remembered only in your own browser (local storage). It
          is never sent to us, and clearing your site data resets it.
        </li>
        <li>
          On the marketing, sign-in and creator pages (never on public series pages), the site owner
          may use PostHog product analytics to see how the app is used. It sets no cookies, records
          no sessions and honours Do Not Track.
        </li>
      </ul>
      <p className="text-sm text-muted-foreground">
        These features arrive in later milestones; this page will be updated to match what ships.
      </p>
    </article>
  );
}
