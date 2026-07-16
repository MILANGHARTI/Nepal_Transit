import type { TransitRoute } from "@mgm/shared-types";

export const DEMO_ROUTES: TransitRoute[] = [
  {
    id: "ratnapark-koteshwor",
    name: "Ratnapark ↔ Koteshwor",
    origin: "Ratnapark",
    destination: "Koteshwor",
    description: "A central eastbound corridor connecting the city core with Baneshwor and Koteshwor.",
    fareNpr: 30,
    status: "active",
    confidence: 86,
    lastVerifiedAt: "2026-07-14T08:15:00.000Z",
    durationMinutes: 38,
    color: "#D62839",
    geometry: [
      { latitude: 27.7068, longitude: 85.3153 },
      { latitude: 27.7006, longitude: 85.326 },
      { latitude: 27.6936, longitude: 85.3425 },
      { latitude: 27.6786, longitude: 85.3497 },
    ],
    stops: [
      { id: "rp", name: "Ratnapark", latitude: 27.7068, longitude: 85.3153, order: 1 },
      { id: "maitighar", name: "Maitighar", latitude: 27.6932, longitude: 85.32, order: 2 },
      { id: "baneshwor", name: "New Baneshwor", latitude: 27.6889, longitude: 85.3358, order: 3 },
      { id: "tinkune", name: "Tinkune", latitude: 27.6845, longitude: 85.349, order: 4 },
      { id: "koteshwor", name: "Koteshwor", latitude: 27.6786, longitude: 85.3497, order: 5 },
    ],
  },
  {
    id: "lagankhel-ratnapark",
    name: "Lagankhel ↔ Ratnapark",
    origin: "Lagankhel",
    destination: "Ratnapark",
    description: "A northbound demonstration route from central Lalitpur through Pulchowk and Tripureshwor.",
    fareNpr: 35,
    status: "active",
    confidence: 79,
    lastVerifiedAt: "2026-07-13T11:30:00.000Z",
    durationMinutes: 42,
    color: "#197149",
    geometry: [
      { latitude: 27.6663, longitude: 85.3227 },
      { latitude: 27.6784, longitude: 85.3168 },
      { latitude: 27.692, longitude: 85.3157 },
      { latitude: 27.7068, longitude: 85.3153 },
    ],
    stops: [
      { id: "lagankhel", name: "Lagankhel", latitude: 27.6663, longitude: 85.3227, order: 1 },
      { id: "pulchowk", name: "Pulchowk", latitude: 27.6784, longitude: 85.3168, order: 2 },
      { id: "kupandole", name: "Kupandole", latitude: 27.6864, longitude: 85.3155, order: 3 },
      { id: "tripureshwor", name: "Tripureshwor", latitude: 27.6934, longitude: 85.3146, order: 4 },
      { id: "ratnapark", name: "Ratnapark", latitude: 27.7068, longitude: 85.3153, order: 5 },
    ],
  },
  {
    id: "kalanki-new-baneshwor",
    name: "Kalanki ↔ New Baneshwor",
    origin: "Kalanki",
    destination: "New Baneshwor",
    description: "A cross-city demonstration corridor through Kalimati, Tripureshwor, and Maitighar.",
    fareNpr: 30,
    status: "active",
    confidence: 82,
    lastVerifiedAt: "2026-07-15T06:45:00.000Z",
    durationMinutes: 45,
    color: "#123B66",
    geometry: [
      { latitude: 27.6931, longitude: 85.281 },
      { latitude: 27.6992, longitude: 85.299 },
      { latitude: 27.6934, longitude: 85.3146 },
      { latitude: 27.6889, longitude: 85.3358 },
    ],
    stops: [
      { id: "kalanki", name: "Kalanki", latitude: 27.6931, longitude: 85.281, order: 1 },
      { id: "kalimati", name: "Kalimati", latitude: 27.6992, longitude: 85.299, order: 2 },
      { id: "tripureshwor-2", name: "Tripureshwor", latitude: 27.6934, longitude: 85.3146, order: 3 },
      { id: "maitighar-2", name: "Maitighar", latitude: 27.6932, longitude: 85.32, order: 4 },
      { id: "new-baneshwor", name: "New Baneshwor", latitude: 27.6889, longitude: 85.3358, order: 5 },
    ],
  },
];

export function getRoute(routeId: string): TransitRoute | undefined {
  return DEMO_ROUTES.find((route) => route.id === routeId);
}
