import { NextResponse } from "next/server";

import { createOsrmRouteProvider } from "@/features/routes/routing/dynamic-route-provider";
import { fixtureRoadPathForRequest } from "@/features/routes/routing/fixture-routes-provider";
import {
  roadGuidanceUnavailableMessage,
  RoutingProviderError,
} from "@/features/routes/routing/routing-errors";
import { routingRequestSchema } from "@/features/routes/routing/routing-request";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = routingRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Choose valid ordered route points before requesting roads." },
      { status: 400 },
    );
  }

  const fixturePath = fixtureRoadPathForRequest(parsed.data);
  const provider = process.env.ROUTING_PROVIDER?.trim() || "fixture";
  if (provider === "fixture") {
    return fixturePath
      ? NextResponse.json({ data: fixturePath })
      : NextResponse.json(
          { error: roadGuidanceUnavailableMessage },
          { status: 503 },
        );
  }

  if (provider !== "osrm") {
    return NextResponse.json(
      { error: "The configured routing provider is not supported." },
      { status: 503 },
    );
  }

  const baseUrl = process.env.OSRM_BASE_URL?.trim();
  if (!baseUrl) {
    return fixturePath
      ? NextResponse.json({ data: fixturePath })
      : NextResponse.json(
          { error: "Road guidance unavailable: OSRM_BASE_URL is not set." },
          { status: 503 },
        );
  }

  try {
    const path = await createOsrmRouteProvider({ baseUrl }).computeRoute(
      parsed.data,
    );
    return path
      ? NextResponse.json({ data: path })
      : NextResponse.json(
          { error: roadGuidanceUnavailableMessage },
          { status: 503 },
        );
  } catch (error) {
    if (fixturePath) return NextResponse.json({ data: fixturePath });
    const message =
      error instanceof RoutingProviderError
        ? error.message
        : "The routing provider could not calculate this route.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
