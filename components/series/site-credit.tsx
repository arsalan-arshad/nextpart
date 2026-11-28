import { brand } from "@/src/config/brand";

export function SiteCredit() {
  return (
    <footer className="mt-12 border-t border-border pt-4 text-center text-xs text-muted-foreground">
      Made with {brand.name}
    </footer>
  );
}
