export interface MetadataSite {
  isConfigured: boolean;
  url: URL;
}

const PRODUCTION_FALLBACK = "https://mgm.invalid";
const DEVELOPMENT_FALLBACK = "http://localhost:3000";

export function resolveMetadataSite(
  configuredValue: string | undefined,
  environment: string | undefined,
): MetadataSite {
  const fallback = new URL(
    environment === "development" ? DEVELOPMENT_FALLBACK : PRODUCTION_FALLBACK,
  );
  const candidate = configuredValue?.trim();
  if (!candidate) return { isConfigured: false, url: fallback };

  try {
    const url = new URL(candidate);
    if (url.protocol !== "https:" && url.protocol !== "http:") {
      return { isConfigured: false, url: fallback };
    }
    return { isConfigured: true, url };
  } catch {
    return { isConfigured: false, url: fallback };
  }
}
