import type { Metadata } from "next";

import { NativeRouteDetailWeb } from "@/components/native-routes/native-route-detail.web";
import {
  getNativeRoute,
  getNativeRouteComments,
} from "@/features/native-routes/repository";

type NativeRoutePageProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ created?: string; index?: string }>;
};

export async function generateMetadata({
  params,
}: NativeRoutePageProps): Promise<Metadata> {
  const { slug } = await params;
  const { route } = await getNativeRoute(slug);
  return {
    title: route
      ? `${route.origin.label} to ${route.destination.label}`
      : "Native Route",
  };
}

export default async function NativeRoutePage({
  params,
  searchParams,
}: NativeRoutePageProps) {
  const { slug } = await params;
  const result = await getNativeRoute(slug);
  const commentResult = result.route
    ? await getNativeRouteComments(result.route.id)
    : { comments: [], notice: null };
  const query = await searchParams;
  const created = query.created;

  return (
    <NativeRouteDetailWeb
      slug={slug}
      indexedRoute={result.route}
      initialComments={commentResult.comments}
      notices={[result.notice, commentResult.notice].filter(
        (notice): notice is string => Boolean(notice),
      )}
      createdDemo={created === "demo"}
      createdDevnet={created === "devnet"}
      indexingDelayed={query.index === "delayed"}
    />
  );
}
