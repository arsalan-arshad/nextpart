import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { isReportReason } from "@/src/modules/moderation";
import { createReport, findReportTarget } from "@/src/server/moderation-repository";
import { rateLimit } from "@/src/server/rate-limit";

export const dynamic = "force-dynamic";

const form = z.object({
  handle: z.string().trim().min(1).max(60),
  slug: z.string().trim().max(80).optional(),
  reason: z.string().refine(isReportReason),
  note: z.string().trim().max(1000).optional(),
  contact: z.union([z.literal(""), z.email().max(200)]).optional(),
  website: z.string().optional(),
});

function back(request: NextRequest, path: string) {
  return NextResponse.redirect(new URL(path, request.url), 303);
}

export async function POST(request: NextRequest) {
  const data = Object.fromEntries(await request.formData());
  const parsed = form.safeParse(data);
  const backToForm = (error: string) => {
    const q = new URLSearchParams({ handle: String(data.handle ?? ""), error });
    if (data.slug) q.set("slug", String(data.slug));
    return back(request, `/report?${q}`);
  };
  if (!parsed.success) return backToForm("invalid");
  const { handle, slug, reason, note, contact, website } = parsed.data;
  // Bots fill the honeypot; pretend it worked.
  if (website) return back(request, "/report/thanks");

  // Last X-Forwarded-For entry is the proxy-appended client address; used as an in-memory key only.
  const ip = request.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() ?? "unknown";
  if (!rateLimit(`report:${ip}`, 5, 3_600_000)) return backToForm("limited");

  const target = await findReportTarget(handle, slug || null);
  if (!target) return backToForm("invalid");
  // Cap how many reports one target can collect per day so a bot cannot flood the queue.
  if (!rateLimit(`report-target:${target.targetId}`, 30, 86_400_000)) {
    return back(request, "/report/thanks");
  }

  await createReport({
    targetType: target.targetType,
    targetId: target.targetId,
    reason: reason as never,
    note: note || null,
    contact: contact || null,
  });
  return back(request, "/report/thanks");
}
