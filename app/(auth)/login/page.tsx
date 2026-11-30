import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { requestLink } from "./actions";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ check?: string; error?: string }>;
}) {
  const { check, error } = await searchParams;
  if (check) redirect("/login/check"); // links from before the check page had its own address
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 px-6">
      <Link href="/" aria-label="NextPart home" className="self-start">
        <Logo />
      </Link>
      <Card className="w-full">
        <CardHeader>
          <CardTitle>Sign in</CardTitle>
          <CardDescription>No password. We email you a one-time link.</CardDescription>
        </CardHeader>
        <CardContent>
          <form action={requestLink} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                name="email"
                type="email"
                placeholder="you@example.com"
                required
                autoComplete="email"
              />
              {error && (
                <p role="alert" className="text-sm text-red-600">
                  {error === "email"
                    ? "Enter a valid email address."
                    : error === "limited"
                      ? "Too many attempts. Try again in a while."
                      : error === "Verification"
                        ? "That sign-in link was already used or has expired. Email yourself a new one below."
                        : "Sign-in failed. Try again."}
                </p>
              )}
            </div>
            <Button type="submit" className="w-full">
              Email me a sign-in link
            </Button>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}
