import Link from "next/link";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { SiteFooter } from "@/components/site-footer";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { brand } from "@/src/config/brand";
import { auth, signOut } from "@/src/server/auth";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  async function logout() {
    "use server";
    await signOut({ redirect: false });
    // Drop cached pages that were rendered while signed in, then leave.
    revalidatePath("/", "layout");
    redirect("/login");
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 sm:px-6">
      <header className="mb-8 flex items-center justify-between gap-3">
        <Link href="/dashboard" className="font-semibold">
          {brand.name}
        </Link>
        <div className="flex items-center gap-3">
          <ThemeToggle className="hidden sm:inline-flex" />
          <span className="hidden truncate text-sm text-muted-foreground sm:inline">
            {session.user.email}
          </span>
          <form action={logout}>
            <Button type="submit" variant="outline" size="sm">
              Sign out
            </Button>
          </form>
        </div>
      </header>
      {children}
      <SiteFooter />
    </div>
  );
}
