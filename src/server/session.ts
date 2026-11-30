import { redirect } from "next/navigation";
import { auth } from "@/src/server/auth";

/**
 * The signed-in user's id for a dashboard page. Next renders a page and its layout at the same
 * time, so right after signing out a page can run before the layout's redirect does; send those
 * requests to /login instead of crashing on a missing session.
 */
export async function requireSessionUserId(): Promise<string> {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  return session.user.id;
}
