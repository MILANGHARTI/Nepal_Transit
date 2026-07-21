import { routeBounds } from "../routing/route-normalization";
import {
  routePathSchema,
  routingWaypointSchema,
  type RouteCoordinate,
} from "../routing/routing-types";

export const satdobatoKingsCollegeDestination = {
  name: "King's College Nepal",
  locality: "Babarmahal, Kathmandu 44600, Nepal",
  coordinates: [85.3279961, 27.6890512] as RouteCoordinate,
  roadEntranceCoordinates: [85.328047, 27.688947] as RouteCoordinate,
  plusCode: "M8QH+J5",
  googlePlaceId: null,
  googlePlaceIdVerified: false,
  googleMapsListingUrl: "https://maps.app.goo.gl/EvCEoV9FY9Cc4s2B8",
  verificationNote:
    "The official public listing and Babarmahal address were checked, but a current Places API Place ID was not available without project credentials. No identifier is invented.",
  fixtureVersion: "2026-07-20.1",
  demonstration: true,
} as const;

export const satdobatoKingsCollegeImportantPoints = routingWaypointSchema
  .array()
  .parse([
    {
      id: "sk-satdobato",
      label: "Satdobato",
      coordinates: [85.324647, 27.658817],
      placeId: null,
      behavior: "stop",
      kind: "origin",
    },
    {
      id: "sk-gwarko",
      label: "Gwarko",
      coordinates: [85.332039, 27.666696],
      placeId: null,
      behavior: "pass-through",
      kind: "waypoint",
    },
    {
      id: "sk-koteshwor",
      label: "Koteshwor",
      coordinates: [85.349528, 27.678938],
      placeId: null,
      behavior: "pass-through",
      kind: "waypoint",
    },
    {
      id: "sk-new-baneshwor",
      label: "New Baneshwor",
      coordinates: [85.335557, 27.688209],
      placeId: null,
      behavior: "pass-through",
      kind: "waypoint",
    },
    {
      id: "sk-bijuli-bazar",
      label: "Bijuli Bazar",
      coordinates: [85.329193, 27.692461],
      placeId: null,
      behavior: "pass-through",
      kind: "waypoint",
    },
    {
      id: "sk-kings-college",
      label: "King's College Nepal",
      coordinates: satdobatoKingsCollegeDestination.coordinates,
      placeId: satdobatoKingsCollegeDestination.googlePlaceId,
      behavior: "stop",
      kind: "destination",
    },
  ]);

const roadPath = [
  [85.324647, 27.658817],
  [85.326831, 27.660368],
  [85.332039, 27.666696],
  [85.333063, 27.667638],
  [85.339776, 27.671276],
  [85.343996, 27.675375],
  [85.349528, 27.678938],
  [85.349198, 27.683178],
  [85.347717, 27.685137],
  [85.346176, 27.685898],
  [85.335557, 27.688209],
  [85.335901, 27.69034],
  [85.329193, 27.692461],
  [85.32857, 27.691594],
  [85.328451, 27.689888],
  [85.328551, 27.690112],
  [85.327954, 27.690414],
  [85.328047, 27.688947],
] satisfies RouteCoordinate[];

export const satdobatoKingsCollegeRoadPath = routePathSchema.parse({
  routeId: "satdobato-kings-college",
  provider: "fixture-osrm",
  mode: "car",
  path: roadPath,
  bounds: routeBounds(roadPath),
  distanceMeters: 6_884,
  durationSeconds: 1_320,
  legs: [
    {
      id: "satdobato-kings-leg",
      startLabel: "Satdobato",
      endLabel: "King's College Nepal",
      distanceMeters: 6_884,
      durationSeconds: 1_320,
      steps: [
        {
          id: "sk-step-1",
          instruction:
            "Leave Satdobato toward Gwarko on the Satdobato–Lagankhel road.",
          distanceMeters: 1_150,
          durationSeconds: 220,
          maneuver: "depart",
        },
        {
          id: "sk-step-2",
          instruction:
            "Continue through Gwarko and join the Kathmandu Ring Road toward Koteshwor.",
          distanceMeters: 2_160,
          durationSeconds: 390,
          maneuver: "straight",
        },
        {
          id: "sk-step-3",
          instruction:
            "At Koteshwor, continue toward New Baneshwor on the mapped Madan Bhandari corridor.",
          distanceMeters: 1_870,
          durationSeconds: 350,
          maneuver: "continue",
        },
        {
          id: "sk-step-4",
          instruction:
            "Continue from New Baneshwor toward Bijuli Bazar and the Dhobikhola corridor.",
          distanceMeters: 1_080,
          durationSeconds: 220,
          maneuver: "continue",
        },
        {
          id: "sk-step-5",
          instruction:
            "Follow the mapped local access roads into Babarmahal toward King's College Nepal.",
          distanceMeters: 560,
          durationSeconds: 120,
          maneuver: "turn",
        },
        {
          id: "sk-step-6",
          instruction: "Arrive at King's College Nepal in Babarmahal.",
          distanceMeters: 64,
          durationSeconds: 20,
          maneuver: "arrive",
        },
      ],
    },
  ],
  warnings: [
    "Demonstration guidance only; road access, closures, traffic, and transport operations can change.",
    "This stored fallback is a simplified OpenStreetMap road path, not live Google navigation or an official transport-authority route.",
  ],
  attribution: {
    label: "OpenStreetMap contributors · road path routed with OSRM",
    url: "https://www.openstreetmap.org/copyright",
    license: "ODbL",
  },
  guidanceLabel: "OpenStreetMap road guidance — MGM demonstration route",
  fixtureVersion: satdobatoKingsCollegeDestination.fixtureVersion,
  demonstration: true,
});

export const satdobatoKingsCollegeFixture = {
  id: "satdobato-kings-college",
  fixtureVersion: satdobatoKingsCollegeDestination.fixtureVersion,
  demonstrationLabel: "MGM demonstration route",
  origin: satdobatoKingsCollegeImportantPoints[0]!,
  destination: satdobatoKingsCollegeDestination,
  importantPoints: satdobatoKingsCollegeImportantPoints,
  roadGuidance: satdobatoKingsCollegeRoadPath,
} as const;
