import { describe, expect, it } from "vitest";

import { resolveMetadataSite } from "./site";

describe("metadata site configuration", () => {
  it("uses the configured public origin", () => {
    const result = resolveMetadataSite(
      "https://mgm.example.org/path",
      "production",
    );

    expect(result.isConfigured).toBe(true);
    expect(result.url.toString()).toBe("https://mgm.example.org/path");
  });

  it("never emits localhost as the production fallback", () => {
    const result = resolveMetadataSite(undefined, "production");

    expect(result.isConfigured).toBe(false);
    expect(result.url.toString()).toBe("https://mgm.invalid/");
  });

  it("keeps localhost available for local development", () => {
    const result = resolveMetadataSite(undefined, "development");

    expect(result.isConfigured).toBe(false);
    expect(result.url.toString()).toBe("http://localhost:3000/");
  });

  it("rejects invalid and unsupported public origins", () => {
    expect(resolveMetadataSite("not a URL", "production").isConfigured).toBe(
      false,
    );
    expect(
      resolveMetadataSite("javascript:alert(1)", "production").isConfigured,
    ).toBe(false);
  });
});
