import type { Metadata } from "next";

import { ExploreRoutesWeb } from "@/components/routes/explore-routes.web";
import {
  nativeRouteToDiscoverable,
  transitRouteToDiscoverable,
} from "@/features/native-routes/model";
import { getNativeRoutes } from "@/features/native-routes/repository";
import { getRoutes } from "@/features/routes/repository";

export const metadata: Metadata = { title: "Explore routes" };

type ExplorePageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function firstValue(value: string | string[] | undefined) {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

export default async function ExplorePage({ searchParams }: ExplorePageProps) {
  const params = await searchParams;
  const [transitResult, nativeResult] = await Promise.all([
    getRoutes(),
    getNativeRoutes(),
  ]);
  const routes = [
    ...transitResult.routes.map(transitRouteToDiscoverable),
    ...nativeResult.routes
      .filter((route) => ["pending", "verified"].includes(route.status))
      .map(nativeRouteToDiscoverable),
  ];

  return (
    <main id="main-content">
      <ExploreRoutesWeb
        routes={routes}
        initialOrigin={firstValue(params.origin)}
        initialDestination={firstValue(params.destination)}
        dataSource={`${
          transitResult.source === "supabase"
            ? "Supabase"
            : "local transit fixtures"
        } + ${
          nativeResult.source === "supabase"
            ? "Supabase Native Routes"
            : "local Native Route fixtures"
        }`}
        notices={[transitResult.notice, nativeResult.notice].filter(
          (notice): notice is string => Boolean(notice),
        )}
        useLocalNativeState={nativeResult.source === "fixture"}
      />
    </main>
  );
}
