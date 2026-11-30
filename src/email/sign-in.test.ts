import { describe, expect, it } from "vitest";
import { signInEmail } from "./sign-in";

describe("signInEmail", () => {
  const mail = signInEmail({
    to: "a@example.com",
    url: "https://nextpart.example/api/auth/callback/email?token=a&b=1",
    minutes: 15,
    siteUrl: "https://nextpart.example",
  });

  it("has the link, expiry and both site links in html and text", () => {
    expect(mail.subject).toBe("Sign in to NextPart");
    for (const body of [mail.html ?? "", mail.text]) {
      expect(body).toContain("15 minutes");
      expect(body).toContain("arsalandev.studio");
    }
    expect(mail.html).toContain("https://nextpart.example");
    expect(mail.text).toContain("token=a&b=1");
  });

  it("escapes the link in html attributes", () => {
    expect(mail.html).toContain("token=a&amp;b=1");
    expect(mail.html).not.toContain("token=a&b=1");
  });
});
