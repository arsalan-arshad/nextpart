import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/logo";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ResendButton } from "@/components/resend-button";
import { readSignInState } from "@/src/server/login-cooldown";
import { resendLink } from "../actions";

export const metadata: Metadata = { title: "Check your email", robots: { index: false } };

export default async function CheckEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; sent?: string }>;
}) {
  const { error, sent } = await searchParams;
  const { email, remaining } = await readSignInState();
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 px-6">
      <Link href="/" aria-label="NextPart home" className="self-start">
        <Logo />
      </Link>
      <Card className="w-full">
        <CardHeader>
          <CardTitle>Check your email</CardTitle>
          <CardDescription>
            {email ? (
              <>
                We sent a sign-in link to <strong>{email}</strong>. It works once and expires in 15
                minutes.
              </>
            ) : (
              "We sent you a sign-in link. It works once and expires in 15 minutes."
            )}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Nothing yet? Check your spam folder, then resend the link.
          </p>
          {sent && !error && remaining > 0 && (
            <p role="status" className="text-sm text-green-700">
              Sent again. Use the newest email: older links stop working.
            </p>
          )}
          {error && (
            <p role="alert" className="text-sm text-red-600">
              {error === "wait"
                ? "A link was just sent. Use that one, or wait for the timer before asking again."
                : error === "limited"
                ? "Too many attempts. Try again in a while."
                : "We couldn't send the link. Try again."}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-3">
            {email && (
              <form action={resendLink}>
                <ResendButton key={remaining} remaining={remaining} />
              </form>
            )}
            <Link href="/login" className="text-sm underline underline-offset-4">
              Use a different email
            </Link>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
