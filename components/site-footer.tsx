import Link from "next/link";
import { ThemeToggle } from "@/components/theme-toggle";
import { brand, githubUrl } from "@/src/config/brand";

export function SiteFooter() {
  const link = "underline underline-offset-4 hover:text-foreground";
  return (
    <footer className="mt-16 border-t border-border pt-6 text-sm text-muted-foreground">
      <nav aria-label="Footer" className="flex flex-wrap gap-x-5 gap-y-2">
        <Link href="/how-it-works" className={link}>
          How it works
        </Link>
        <Link href="/faq" className={link}>
          FAQ
        </Link>
        <Link href="/privacy" className={link}>
          Privacy
        </Link>
        <Link href="/terms" className={link}>
          Terms
        </Link>
        <a href={githubUrl()} className={link} rel="noopener noreferrer">
          GitHub
        </a>
        <a href={brand.authorSite} className={link} rel="noopener noreferrer">
          {new URL(brand.authorSite).host}
        </a>
      </nav>
      <p className="mt-3">
        {brand.name} is open source ({brand.licence}). Made by{" "}
        <a href={brand.authorSite} className={link} rel="noopener noreferrer">
          {brand.author}
        </a>
        . Not affiliated with Instagram, TikTok or YouTube.
      </p>
      <ThemeToggle className="mt-4" />
    </footer>
  );
}
