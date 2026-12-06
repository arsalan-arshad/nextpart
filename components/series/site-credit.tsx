import { ThemeToggle } from "@/components/theme-toggle";
import { appOrigin, brand } from "@/src/config/brand";

export function SiteCredit({ reportHref }: { reportHref?: string }) {
  return (
    <footer className="mt-12 border-t border-border pt-4 text-center text-xs text-muted-foreground">
      Made with{" "}
      <a href={appOrigin()} className="underline underline-offset-2">
        {brand.name}
      </a>
      {reportHref && (
        <>
          {" · "}
          <a href={reportHref} rel="nofollow" className="underline underline-offset-2">
            Report
          </a>
        </>
      )}
      {" · "}
      <a href={brand.authorSite} rel="noopener noreferrer" className="underline underline-offset-2">
        {new URL(brand.authorSite).host}
      </a>
      <div className="mt-3">
        <ThemeToggle />
      </div>
    </footer>
  );
}
