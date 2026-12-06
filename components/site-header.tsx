import Link from "next/link";
import { Logo } from "@/components/logo";
import { ThemeIconToggle } from "@/components/theme-toggle";

export function SiteHeader({ signedIn }: { signedIn: boolean }) {
  const link =
    "text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline";
  return (
    <header className="flex items-center justify-between gap-4 pb-6">
      <Link href="/" aria-label="NextPart home">
        <Logo />
      </Link>
      <nav aria-label="Main" className="flex items-center gap-4 sm:gap-6">
        <Link href="/how-it-works" className={`${link} hidden sm:inline`}>
          How it works
        </Link>
        <Link href="/faq" className={`${link} hidden sm:inline`}>
          FAQ
        </Link>
        <ThemeIconToggle />
        <Link
          href={signedIn ? "/dashboard" : "/login"}
          className="rounded-md border border-border bg-card px-3 py-1.5 text-sm font-medium hover:bg-muted"
        >
          {signedIn ? "Dashboard" : "Sign in"}
        </Link>
      </nav>
    </header>
  );
}
