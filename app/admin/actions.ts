"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { adminLogout, requireAdmin } from "@/src/server/admin-auth";
import { applyModeration } from "@/src/server/moderation-repository";

const schema = z.object({
  action: z.enum(["dismiss", "hide_series", "restore_series", "suspend_user", "restore_user"]),
  reportId: z.uuid().optional(),
  seriesId: z.uuid().optional(),
  userId: z.uuid().optional(),
});

export async function moderate(formData: FormData): Promise<void> {
  await requireAdmin();
  const raw = Object.fromEntries([...formData.entries()].filter(([, v]) => v !== ""));
  const parsed = schema.safeParse(raw);
  if (!parsed.success) return;
  await applyModeration(parsed.data);
  revalidatePath("/admin");
}

export async function logout(): Promise<void> {
  await adminLogout();
  redirect("/admin/login");
}
