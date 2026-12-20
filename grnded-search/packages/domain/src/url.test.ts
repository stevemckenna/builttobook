import { describe, expect, it } from "vitest";
import { assertFetchableUrl, isBlockedAddress, normalizeDomain, normalizeUrl } from "./url";

describe("normalizeDomain", () => {
  it("lower-cases, strips scheme, www and trailing dot", () => {
    expect(normalizeDomain("HTTPS://WWW.Example.COM./path")).toBe("example.com");
    expect(normalizeDomain("  prairie-survey.example  ")).toBe("prairie-survey.example");
  });
  it("rejects IPs, single labels and empty input", () => {
    expect(() => normalizeDomain("10.0.0.1")).toThrow();
    expect(() => normalizeDomain("localhost")).toThrow();
    expect(() => normalizeDomain("")).toThrow();
  });
});

describe("normalizeUrl", () => {
  it("drops fragments, tracking params, default port and trailing slash", () => {
    expect(normalizeUrl("HTTPS://Example.com:443/Services/?utm_source=x&gclid=1#top")).toBe(
      "https://example.com/Services",
    );
  });
  it("keeps meaningful params, sorted", () => {
    expect(normalizeUrl("https://example.com/p?sku=2&color=red&utm_medium=email")).toBe(
      "https://example.com/p?color=red&sku=2",
    );
  });
  it("keeps the root slash and preserves path case", () => {
    expect(normalizeUrl("https://example.com")).toBe("https://example.com/");
    expect(normalizeUrl("https://example.com/About")).not.toBe(normalizeUrl("https://example.com/about"));
  });
  it("rejects non-http schemes", () => {
    expect(() => normalizeUrl("ftp://example.com/")).toThrow();
    expect(() => normalizeUrl("javascript:alert(1)")).toThrow();
  });
});

describe("isBlockedAddress", () => {
  it.each([
    "127.0.0.1",
    "10.1.2.3",
    "172.16.5.5",
    "192.168.1.1",
    "169.254.169.254",
    "0.0.0.0",
    "100.64.0.1",
    "::1",
    "::",
    "fd00::1",
    "fe80::1",
    "::ffff:127.0.0.1",
    "::ffff:7f00:1",
    "not-an-ip",
  ])("blocks %s", (ip) => expect(isBlockedAddress(ip)).toBe(true));

  it.each(["8.8.8.8", "142.250.72.14", "2606:4700:4700::1111"])("allows public %s", (ip) =>
    expect(isBlockedAddress(ip)).toBe(false),
  );
});

describe("assertFetchableUrl", () => {
  const policy = { allowedHosts: ["prairie-survey.example"] };
  it("allows the authorized host and its subdomains", () => {
    expect(assertFetchableUrl("https://prairie-survey.example/services", policy).hostname).toBe(
      "prairie-survey.example",
    );
    expect(() => assertFetchableUrl("https://www.prairie-survey.example/", policy)).not.toThrow();
  });
  it.each([
    "https://other.example/",
    "https://prairie-survey.example.evil.example/",
    "http://localhost/",
    "http://127.0.0.1/",
    "http://169.254.169.254/latest/meta-data",
    "http://[::1]/",
    "https://user:pass@prairie-survey.example/",
    "https://prairie-survey.example:8080/",
    "file:///etc/passwd",
    "gopher://prairie-survey.example/",
    "http://metadata.google.internal/",
  ])("rejects %s", (u) => expect(() => assertFetchableUrl(u, policy)).toThrow());
});
