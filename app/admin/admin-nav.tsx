import Link from "next/link";
import { Button } from "@/components/ui/button";
import { logout } from "./actions";

const LINKS = [
  { href: "/admin", label: "Reports", key: "reports" },
  { href: "/admin/accounts", label: "Accounts", key: "accounts" },
  { href: "/admin/analytics", label: "Analytics", key: "analytics" },
  { href: "/admin/verifications", label: "Verification", key: "verification" },
  { href: "/admin/password", label: "Password", key: "password" },
] as const;

export function AdminNav({ current }: { current: (typeof LINKS)[number]["key"] }) {
  return (
    <nav aria-label="Admin" className="flex flex-wrap items-center gap-4 text-sm">
      {LINKS.map((l) => (
        <Link
          key={l.key}
          href={l.href}
          aria-current={current === l.key ? "page" : undefined}
          className={current === l.key ? "font-semibold" : "underline"}
        >
          {l.label}
        </Link>
      ))}
      <form action={logout} className="ml-auto">
        <Button type="submit" variant="outline" size="sm">
          Sign out
        </Button>
      </form>
    </nav>
  );
}
