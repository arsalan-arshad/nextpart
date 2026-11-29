import type { Metadata } from "next";
import { z } from "zod";
import { redirect } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { headers } from "next/headers";
import { signIn } from "@/src/server/auth";
import { rateLimit } from "@/src/server/rate-limit";

export const metadata: Metadata = { title: "Sign in" };

async function requestLink(formData: FormData) {
  "use server";
  const email = z.string().trim().email().safeParse(formData.get("email"));
  if (!email.success) redirect("/login?error=email");
  // The proxy appends the real client address last; the IP is an in-memory key only.
  const forwarded = (await headers()).get("x-forwarded-for") ?? "unknown";
  const ip = forwarded.split(",").at(-1)?.trim() ?? "unknown";
  if (!rateLimit(`magic-ip:${ip}`, 20, 3_600_000)) redirect("/login?error=limited");
  await signIn("email", { email: email.data, redirectTo: "/dashboard" });
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ check?: string; error?: string }>;
}) {
  const { check, error } = await searchParams;
  return (
    <main className="mx-auto flex min-h-dvh max-w-md items-center px-6">
      <Card className="w-full">
        <CardHeader>
          <CardTitle>{check ? "Check your email" : "Sign in"}</CardTitle>
          <CardDescription>
            {check
              ? "We sent you a sign-in link. It works once and expires in 15 minutes."
              : "No password. We email you a one-time link."}
          </CardDescription>
        </CardHeader>
        {!check && (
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
                        : "Sign-in failed. Try again."}
                  </p>
                )}
              </div>
              <Button type="submit" className="w-full">
                Email me a sign-in link
              </Button>
            </form>
          </CardContent>
        )}
      </Card>
    </main>
  );
}
