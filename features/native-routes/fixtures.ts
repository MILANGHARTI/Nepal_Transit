import type { NativeRoute, NativeRouteComment } from "./model";
import { nativeRouteRecordSchema } from "./schema";

const fixtureRecords = nativeRouteRecordSchema.array().parse([
  {
    id: "15200000-0000-4000-8000-000000000001",
    slug: "boudha-patan-community-microbus",
    payloadVersion: 1,
    origin: {
      label: "Boudha",
      placeId: null,
      coordinates: [85.3616, 27.7215],
    },
    destination: {
      label: "Patan Dhoka",
      placeId: null,
      coordinates: [85.3201, 27.6761],
    },
    travelMode: "microbus",
    routePoints: [
      {
        id: "boudha-origin",
        label: "Boudha",
        coordinates: [85.3616, 27.7215],
        behavior: "stop",
      },
      {
        id: "gaushala-waypoint",
        label: "Gaushala",
        coordinates: [85.3437, 27.7074],
        behavior: "pass-through",
      },
      {
        id: "baneshwor-waypoint",
        label: "New Baneshwor",
        coordinates: [85.3358, 27.6889],
        behavior: "pass-through",
      },
      {
        id: "patan-dhoka-destination",
        label: "Patan Dhoka",
        coordinates: [85.3201, 27.6761],
        behavior: "stop",
      },
    ],
    estimatedDurationMinutes: 52,
    estimatedCostNpr: 45,
    longJourney: false,
    bestTravelTime: "Before 8:00 AM or after 7:00 PM",
    accessibilityInfo: null,
    trafficWarning: "New Baneshwor can be slow during office hours.",
    roadConditionWarning: null,
    localTip: "Ask for the Patan Dhoka stop before crossing the bridge.",
    description:
      "A demonstration community microbus connection from Boudha toward Patan Dhoka.",
    submitterWallet: "8Kd9sGqNwP2fMm4uVYc7Zx1Rb3Lt6AeHjQp5CnWs",
    submitterReputation: 132,
    canonicalPayloadHash:
      "bcedc8619463817f0aa53ee9ddb49467a529db5407aedeb38bb4feb449b3723e",
    chainProposalAddress: null,
    transactionSignature: null,
    status: "verified",
    confirmationCount: 4,
    challengeCount: 1,
    trustScore: 88,
    likeCount: 7,
    commentCount: 2,
    lastConfirmedAt: "2026-07-18T03:20:00.000Z",
    createdAt: "2026-07-10T05:00:00.000Z",
    updatedAt: "2026-07-18T03:20:00.000Z",
    isDemo: true,
  },
  {
    id: "15200000-0000-4000-8000-000000000002",
    slug: "kirtipur-kalimati-community-bicycle",
    payloadVersion: 1,
    origin: {
      label: "Kirtipur",
      placeId: null,
      coordinates: [85.2778, 27.678],
    },
    destination: {
      label: "Kalimati",
      placeId: null,
      coordinates: [85.299, 27.6992],
    },
    travelMode: "bicycle",
    routePoints: [
      {
        id: "kirtipur-origin",
        label: "Kirtipur",
        coordinates: [85.2778, 27.678],
        behavior: "stop",
      },
      {
        id: "chobhar-waypoint",
        label: "Chobhar road junction",
        coordinates: [85.291, 27.6744],
        behavior: "pass-through",
      },
      {
        id: "balkhu-waypoint",
        label: "Balkhu",
        coordinates: [85.2951, 27.683],
        behavior: "pass-through",
      },
      {
        id: "kalimati-destination",
        label: "Kalimati",
        coordinates: [85.299, 27.6992],
        behavior: "stop",
      },
    ],
    estimatedDurationMinutes: 36,
    estimatedCostNpr: 0,
    longJourney: false,
    bestTravelTime: "Daylight hours",
    accessibilityInfo: null,
    trafficWarning: "Share the road carefully near Balkhu.",
    roadConditionWarning: "Some shoulder sections are narrow.",
    localTip: "Use the quieter riverside section when conditions allow.",
    description:
      "A demonstration bicycle suggestion based on contributor-selected points.",
    submitterWallet: "6Qp2Lw8mVr5aNc7xDs1Ht4Yk9Ze3BgUfJmWqR2Tb",
    submitterReputation: 96,
    canonicalPayloadHash:
      "faab6b8882712f6af5840add9601614198b9c60e1bdc0a9834c4911224b7c6f4",
    chainProposalAddress: null,
    transactionSignature: null,
    status: "pending",
    confirmationCount: 2,
    challengeCount: 0,
    trustScore: 61,
    likeCount: 18,
    commentCount: 1,
    lastConfirmedAt: "2026-07-19T06:10:00.000Z",
    createdAt: "2026-07-17T08:00:00.000Z",
    updatedAt: "2026-07-19T06:10:00.000Z",
    isDemo: true,
  },
]);

export const demoNativeRoutes: NativeRoute[] = fixtureRecords.map(
  (route, routeIndex) => ({
    ...route,
    verifications: Array.from(
      { length: route.confirmationCount + route.challengeCount },
      (_, index) => ({
        wallet: `DemoNativeVerifier${routeIndex + 1}${index + 1}Wallet`,
        choice:
          index < route.confirmationCount
            ? ("confirm" as const)
            : ("challenge" as const),
        weight: 100,
        createdAt: route.lastConfirmedAt ?? route.createdAt,
        transactionSignature: null,
      }),
    ),
  }),
);

export const demoNativeRouteComments: NativeRouteComment[] = [
  {
    id: "25200000-0000-4000-8000-000000000001",
    routeId: "15200000-0000-4000-8000-000000000001",
    authorWallet: "5Xk7Wp3Nc9Vt2Lm8Qa4Hs6Df1YzRbEeUgJwPqK4M",
    body: "The New Baneshwor transfer point is easy to miss after dark.",
    likeCount: 5,
    dislikeCount: 0,
    viewerReaction: null,
    createdAt: "2026-07-18T04:00:00.000Z",
    deletedAt: null,
    reportCount: 0,
    isDemo: true,
  },
  {
    id: "25200000-0000-4000-8000-000000000002",
    routeId: "15200000-0000-4000-8000-000000000001",
    authorWallet: "7Lm4Rt8Yq2Vk5Cs9Pe1Wu6Ah3DfNzXbJmGkQwS5E",
    body: "Morning travel was close to the listed time in this demo.",
    likeCount: 2,
    dislikeCount: 1,
    viewerReaction: null,
    createdAt: "2026-07-18T05:15:00.000Z",
    deletedAt: null,
    reportCount: 0,
    isDemo: true,
  },
  {
    id: "25200000-0000-4000-8000-000000000003",
    routeId: "15200000-0000-4000-8000-000000000002",
    authorWallet: "4Ts8Kp2Vn6Lm3Yq9Dw5Rg1Xa7HcFzUbJeNwQmP4S",
    body: "The Balkhu shoulder needs extra caution.",
    likeCount: 18,
    dislikeCount: 0,
    viewerReaction: null,
    createdAt: "2026-07-19T07:00:00.000Z",
    deletedAt: null,
    reportCount: 0,
    isDemo: true,
  },
];
