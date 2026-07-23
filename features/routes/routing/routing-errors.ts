export class RoutingProviderError extends Error {
  constructor(
    message: string,
    readonly category:
      "configuration" | "invalid-request" | "provider" | "no-route",
  ) {
    super(message);
    this.name = "RoutingProviderError";
  }
}

export const roadGuidanceUnavailableMessage =
  "Road guidance unavailable. MGM has kept the contributor points visible and has not drawn a direct line.";
