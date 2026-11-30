import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { users } from "../src/db/schema";
import { getDb, closeDb } from "../src/server/db";
import { addPart, createSeries, publishSeries, setHandle } from "../src/server/series-repository";

export interface Fixture {
  userId: string;
  handle: string;
  publishedSlug: string;
  draftSlug: string;
  shortCode: string;
  draftShortCode: string;
  seriesId: string;
  draftPartId: string;
  parts: { id: string; title: string }[];
  cleanup: () => Promise<void>;
}

/** Creates a creator with one published (3 parts) and one draft series. Test-only. */
export async function createFixture(): Promise<Fixture> {
  const db = getDb();
  const tag = randomUUID().slice(0, 8);
  const [user] = await db
    .insert(users)
    .values({ email: `e2e-${tag}@test.invalid` })
    .returning();
  if (!user) throw new Error("fixture user");
  const handle = await setHandle(user.id, `e2e.${tag}`);

  const pub = await createSeries(user.id, {
    title: "E2E Published",
    slug: "e2e-published",
    description: "Fixture series",
  });
  const parts = [];
  for (const [i, v] of ["abcdef01", "abcdef02", "abcdef03"].entries()) {
    const p = await addPart(user.id, pub.id, {
      url: `https://www.youtube.com/shorts/${v}`,
      title: `Part title ${i + 1}`,
    });
    parts.push({ id: p.id, title: p.title ?? "" });
  }
  await publishSeries(user.id, pub.id);

  const draft = await createSeries(user.id, { title: "E2E Draft", slug: "e2e-draft" });
  const draftPart = await addPart(user.id, draft.id, {
    url: "https://www.youtube.com/shorts/abcdef09",
    title: "Secret",
  });

  return {
    userId: user.id,
    handle,
    publishedSlug: "e2e-published",
    draftSlug: "e2e-draft",
    shortCode: pub.shortCode,
    draftShortCode: draft.shortCode,
    seriesId: pub.id,
    draftPartId: draftPart.id,
    parts,
    cleanup: async () => {
      await getDb().delete(users).where(eq(users.id, user.id));
      await closeDb();
    },
  };
}
