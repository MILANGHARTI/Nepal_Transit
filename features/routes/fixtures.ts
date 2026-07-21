import { demoRouteListSchema } from "./schema";
import {
  satdobatoKingsCollegeImportantPoints,
  satdobatoKingsCollegeRoadPath,
} from "./fixtures/satdobato-kings-college";

export const demoRoutes = demoRouteListSchema.parse([
  {
    id: "ratnapark-koteshwor",
    routeHash:
      "782101a0eff0a16bef1533b7fef619fcd82220b37057b19fb075f4c66db210ab",
    name: "Ratnapark to Koteshwor",
    origin: "Ratnapark",
    destination: "Koteshwor",
    description:
      "A demonstration eastbound corridor through Putalisadak, New Baneshwor, and Tinkune.",
    fareNpr: 35,
    status: "active",
    confidence: 92,
    durationMinutes: 38,
    color: "#B4233B",
    geometry: [
      [85.3153, 27.7068],
      [85.3235, 27.7031],
      [85.3358, 27.6889],
      [85.349, 27.6845],
      [85.3497, 27.6786],
    ],
    roadGuidance: null,
    stops: [
      {
        id: "rp-ratnapark",
        name: "Ratnapark",
        order: 1,
        coordinates: [85.3153, 27.7068],
      },
      {
        id: "rp-putalisadak",
        name: "Putalisadak",
        order: 2,
        coordinates: [85.3235, 27.7031],
      },
      {
        id: "rp-baneshwor",
        name: "New Baneshwor",
        order: 3,
        coordinates: [85.3358, 27.6889],
      },
      {
        id: "rp-tinkune",
        name: "Tinkune",
        order: 4,
        coordinates: [85.349, 27.6845],
      },
      {
        id: "rp-koteshwor",
        name: "Koteshwor",
        order: 5,
        coordinates: [85.3497, 27.6786],
      },
    ],
    crowdLevel: "moderate",
    delayMinutes: 0,
    roadWarning: null,
    lastVerifiedAt: "2026-07-14T08:15:00.000Z",
    isDemo: true,
  },
  {
    id: "lagankhel-ratnapark",
    routeHash:
      "ef72fcb40c97e6f21db289c5b919f3c1f22db8519a657fbdad0f88787e9807e3",
    name: "Lagankhel to Ratnapark",
    origin: "Lagankhel",
    destination: "Ratnapark",
    description:
      "A demonstration northbound corridor through Jawalakhel, Pulchowk, Thapathali, and Tripureshwor.",
    fareNpr: 30,
    status: "active",
    confidence: 88,
    durationMinutes: 42,
    color: "#176B4D",
    geometry: [
      [85.3227, 27.6663],
      [85.3161, 27.6722],
      [85.3168, 27.6784],
      [85.315, 27.6902],
      [85.3146, 27.6934],
      [85.3153, 27.7068],
    ],
    roadGuidance: null,
    stops: [
      {
        id: "lr-lagankhel",
        name: "Lagankhel",
        order: 1,
        coordinates: [85.3227, 27.6663],
      },
      {
        id: "lr-jawalakhel",
        name: "Jawalakhel",
        order: 2,
        coordinates: [85.3161, 27.6722],
      },
      {
        id: "lr-pulchowk",
        name: "Pulchowk",
        order: 3,
        coordinates: [85.3168, 27.6784],
      },
      {
        id: "lr-thapathali",
        name: "Thapathali",
        order: 4,
        coordinates: [85.315, 27.6902],
      },
      {
        id: "lr-tripureshwor",
        name: "Tripureshwor",
        order: 5,
        coordinates: [85.3146, 27.6934],
      },
      {
        id: "lr-ratnapark",
        name: "Ratnapark",
        order: 6,
        coordinates: [85.3153, 27.7068],
      },
    ],
    crowdLevel: "low",
    delayMinutes: 0,
    roadWarning: null,
    lastVerifiedAt: "2026-07-13T11:30:00.000Z",
    isDemo: true,
  },
  {
    id: "satdobato-kings-college",
    routeHash:
      "6506cf88c1ec5a0462589be92cb18d7d2c2b96767f19cda3a7d79c06b126f73e",
    name: "Satdobato to King's College Nepal",
    origin: "Satdobato",
    destination: "King's College Nepal",
    description:
      "A road-following demonstration from Satdobato through Gwarko, Koteshwor, New Baneshwor, and Bijuli Bazar to King's College Nepal in Babarmahal.",
    fareNpr: 45,
    status: "active",
    confidence: 94,
    durationMinutes: 22,
    color: "#8C3B72",
    geometry: satdobatoKingsCollegeRoadPath.path,
    roadGuidance: satdobatoKingsCollegeRoadPath,
    stops: satdobatoKingsCollegeImportantPoints.map((point, index) => ({
      id: point.id,
      name: point.label,
      order: index + 1,
      coordinates: point.coordinates,
    })),
    crowdLevel: "moderate",
    delayMinutes: 0,
    roadWarning:
      "Demonstration guidance only; road access and transport operations can change.",
    lastVerifiedAt: "2026-07-20T12:00:00.000Z",
    isDemo: true,
  },
]);
