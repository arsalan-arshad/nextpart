import { describe, expect, it } from "vitest";
import { MEDIA_FILE, mediaPath } from "./media";

const SHA = "54e77b44c5dc451d09b27e37534e8565b353413c";

describe("mediaPath", () => {
  it("maps a bucket link to our own path", () => {
    expect(mediaPath(`https://npmedia.arsalandev.studio/thumbs/${SHA}.webp`)).toBe(
      `/media/thumbs/${SHA}.webp`,
    );
    expect(mediaPath(`https://pub-abc.r2.dev/thumbs/${SHA}.jpg`)).toBe(`/media/thumbs/${SHA}.jpg`);
  });

  it("leaves everything else alone", () => {
    for (const u of [
      null,
      undefined,
      "",
      "https://i.ytimg.com/vi/abc/hqdefault.jpg",
      `http://npmedia.arsalandev.studio/thumbs/${SHA}.webp`,
      `https://npmedia.arsalandev.studio/other/${SHA}.webp`,
      `https://npmedia.arsalandev.studio/thumbs/${SHA}.webp?x=1`,
      `https://npmedia.arsalandev.studio/thumbs/../${SHA}.webp`,
      `https://npmedia.arsalandev.studio/thumbs/${SHA.slice(1)}.webp`,
      `https://npmedia.arsalandev.studio/thumbs/${SHA}.svg`,
    ]) {
      expect(mediaPath(u)).toBeNull();
    }
  });

  it("only accepts content-addressed file names", () => {
    expect(MEDIA_FILE.test(`${SHA}.webp`)).toBe(true);
    for (const f of [
      "../x.webp",
      `${SHA}.webp/..`,
      `${SHA.toUpperCase()}.webp`,
      "a.webp",
      `${SHA}.exe`,
    ]) {
      expect(MEDIA_FILE.test(f)).toBe(false);
    }
  });
});
