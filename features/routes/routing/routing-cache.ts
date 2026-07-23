import type { RoutePath } from "./routing-types";

const MAX_ROUTING_CACHE_ENTRIES = 50;
const routingCache = new Map<string, RoutePath>();

export function getCachedRoute(key: string) {
  return routingCache.get(key) ?? null;
}

export function cacheRoute(key: string, path: RoutePath) {
  routingCache.delete(key);
  routingCache.set(key, path);
  if (routingCache.size > MAX_ROUTING_CACHE_ENTRIES) {
    const oldestKey = routingCache.keys().next().value;
    if (oldestKey) routingCache.delete(oldestKey);
  }
}

export function clearRoutingCacheForTests() {
  routingCache.clear();
}
