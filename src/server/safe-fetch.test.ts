import { describe, expect, it } from "vitest";
import { fetchImage, isPrivateIp } from "./safe-fetch";

describe("isPrivateIp", () => {
  it("flags non-public addresses", () => {
    for (const ip of [
      "127.0.0.1",
      "10.1.2.3",
      "192.168.1.1",
      "172.16.0.1",
      "169.254.169.254",
      "100.64.0.1",
      "0.0.0.0",
      "::1",
      "fd00::1",
      "fe80::1",
      "::ffff:10.0.0.1",
    ]) {
      expect(isPrivateIp(ip), ip).toBe(true);
    }
  });
  it("allows public addresses", () => {
    for (const ip of ["8.8.8.8", "142.250.1.1", "2606:4700:4700::1111"]) {
      expect(isPrivateIp(ip), ip).toBe(false);
    }
  });
});

describe("fetchImage", () => {
  it("refuses non-https, odd ports and private hosts without any request", async () => {
    expect(await fetchImage("http://example.com/a.jpg")).toBeNull();
    expect(await fetchImage("https://example.com:8443/a.jpg")).toBeNull();
    expect(await fetchImage("https://127.0.0.1/a.jpg")).toBeNull();
    expect(await fetchImage("https://localhost/a.jpg")).toBeNull();
    expect(await fetchImage("not a url")).toBeNull();
  });
});
