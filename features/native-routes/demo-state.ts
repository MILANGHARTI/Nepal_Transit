import { demoNativeRouteComments, demoNativeRoutes } from "./fixtures";
import type { NativeRoute, NativeRouteComment } from "./model";
import {
  nativeRouteCommentBodySchema,
  type NativeRouteReaction,
} from "./schema";

export const COMMENT_COOLDOWN_MS = 10_000;

export interface NativeRouteReactionRecord {
  commentId: string;
  wallet: string;
  reaction: NativeRouteReaction;
}

export interface NativeRouteDemoState {
  routes: NativeRoute[];
  comments: NativeRouteComment[];
  reactions: NativeRouteReactionRecord[];
  lastCommentAt: Record<string, number>;
  reports: string[];
}

export const initialNativeRouteDemoState: NativeRouteDemoState = {
  routes: demoNativeRoutes,
  comments: demoNativeRouteComments,
  reactions: [],
  lastCommentAt: {},
  reports: [],
};

function updateRoute(
  state: NativeRouteDemoState,
  routeId: string,
  update: (route: NativeRoute) => NativeRoute,
) {
  return state.routes.map((route) =>
    route.id === routeId ? update(route) : route,
  );
}

export function addDemoNativeRoute(
  state: NativeRouteDemoState,
  route: NativeRoute,
): NativeRouteDemoState {
  if (state.routes.some((candidate) => candidate.id === route.id)) {
    throw new Error("This Native Route has already been added.");
  }
  return { ...state, routes: [route, ...state.routes] };
}

export function verifyDemoNativeRoute(
  state: NativeRouteDemoState,
  routeId: string,
  wallet: string,
  choice: "confirm" | "challenge",
  now = new Date().toISOString(),
): NativeRouteDemoState {
  const route = state.routes.find((candidate) => candidate.id === routeId);
  if (!route) throw new Error("The demonstration Native Route was not found.");
  if (route.status !== "pending") {
    throw new Error("This Native Route proposal is already final.");
  }
  if (route.submitterWallet === wallet) {
    throw new Error("A submitter cannot verify their own Native Route.");
  }
  if (
    route.verifications.some((verification) => verification.wallet === wallet)
  ) {
    throw new Error("This wallet has already verified the Native Route.");
  }

  return {
    ...state,
    routes: updateRoute(state, routeId, (candidate) => ({
      ...candidate,
      confirmationCount:
        candidate.confirmationCount + (choice === "confirm" ? 1 : 0),
      challengeCount:
        candidate.challengeCount + (choice === "challenge" ? 1 : 0),
      lastConfirmedAt: now,
      updatedAt: now,
      verifications: [
        ...candidate.verifications,
        {
          wallet,
          choice,
          weight: 100,
          createdAt: now,
          transactionSignature: null,
        },
      ],
    })),
  };
}

export function finalizeDemoNativeRoute(
  state: NativeRouteDemoState,
  routeId: string,
  now = new Date().toISOString(),
): NativeRouteDemoState {
  const route = state.routes.find((candidate) => candidate.id === routeId);
  if (!route) throw new Error("The demonstration Native Route was not found.");
  if (route.status !== "pending") {
    throw new Error("This Native Route proposal is already final.");
  }
  const total = route.confirmationCount + route.challengeCount;
  if (total < 3) {
    throw new Error("At least three independent verifiers are required.");
  }
  const accepted = route.confirmationCount > route.challengeCount;
  return {
    ...state,
    routes: updateRoute(state, routeId, (candidate) => ({
      ...candidate,
      status: accepted ? "verified" : "rejected",
      trustScore: accepted
        ? Math.min(100, Math.max(70, candidate.trustScore + 15))
        : Math.min(candidate.trustScore, 25),
      submitterReputation: Math.max(
        1,
        Math.min(1_000, candidate.submitterReputation + (accepted ? 10 : -10)),
      ),
      updatedAt: now,
    })),
  };
}

export function addDemoNativeRouteComment(
  state: NativeRouteDemoState,
  routeId: string,
  wallet: string,
  body: string,
  targetPointId: string | null = null,
  now = Date.now(),
): NativeRouteDemoState {
  const route = state.routes.find((candidate) => candidate.id === routeId);
  if (!route) {
    throw new Error("The Native Route was not found.");
  }
  if (
    targetPointId !== null &&
    !route.routePoints.some((point) => point.id === targetPointId)
  ) {
    throw new Error("The selected waypoint does not belong to this route.");
  }
  const normalized = nativeRouteCommentBodySchema.parse(body);
  const previous = state.lastCommentAt[wallet];
  if (previous !== undefined && now - previous < COMMENT_COOLDOWN_MS) {
    throw new Error("Wait a few seconds before posting another comment.");
  }
  const comment: NativeRouteComment = {
    id: crypto.randomUUID(),
    routeId,
    targetPointId,
    authorWallet: wallet,
    body: normalized,
    likeCount: 0,
    dislikeCount: 0,
    viewerReaction: null,
    createdAt: new Date(now).toISOString(),
    deletedAt: null,
    reportCount: 0,
    isDemo: true,
  };
  return {
    ...state,
    comments: [comment, ...state.comments],
    routes: updateRoute(state, routeId, (route) => ({
      ...route,
      commentCount: route.commentCount + 1,
    })),
    lastCommentAt: { ...state.lastCommentAt, [wallet]: now },
  };
}

export function deleteDemoNativeRouteComment(
  state: NativeRouteDemoState,
  commentId: string,
  wallet: string,
  now = new Date().toISOString(),
): NativeRouteDemoState {
  const comment = state.comments.find(
    (candidate) => candidate.id === commentId,
  );
  if (!comment) throw new Error("The comment was not found.");
  if (comment.authorWallet !== wallet) {
    throw new Error("Only the comment author can delete this comment.");
  }
  if (comment.deletedAt) return state;
  return {
    ...state,
    comments: state.comments.map((candidate) =>
      candidate.id === commentId
        ? { ...candidate, body: "[deleted]", deletedAt: now }
        : candidate,
    ),
    routes: updateRoute(state, comment.routeId, (route) => ({
      ...route,
      commentCount: Math.max(0, route.commentCount - 1),
      likeCount: Math.max(0, route.likeCount - comment.likeCount),
    })),
  };
}

export function reportDemoNativeRouteComment(
  state: NativeRouteDemoState,
  commentId: string,
  wallet: string,
): NativeRouteDemoState {
  const comment = state.comments.find(
    (candidate) => candidate.id === commentId,
  );
  if (!comment) throw new Error("The comment was not found.");
  if (comment.deletedAt) throw new Error("The comment is no longer available.");
  const reportKey = `${commentId}:${wallet}`;
  if (state.reports.includes(reportKey)) {
    throw new Error("This wallet has already reported the comment.");
  }
  return {
    ...state,
    reports: [...state.reports, reportKey],
    comments: state.comments.map((candidate) =>
      candidate.id === commentId
        ? { ...candidate, reportCount: candidate.reportCount + 1 }
        : candidate,
    ),
  };
}

export function setDemoNativeRouteCommentReaction(
  state: NativeRouteDemoState,
  commentId: string,
  wallet: string,
  reaction: NativeRouteReaction | null,
): NativeRouteDemoState {
  const comment = state.comments.find(
    (candidate) => candidate.id === commentId,
  );
  if (!comment) throw new Error("The comment was not found.");
  if (comment.deletedAt) throw new Error("The comment is no longer available.");
  if (comment.authorWallet === wallet && reaction === "like") {
    throw new Error("A comment author cannot like their own comment.");
  }

  const previous = state.reactions.find(
    (candidate) =>
      candidate.commentId === commentId && candidate.wallet === wallet,
  );
  const reactions = state.reactions.filter(
    (candidate) =>
      candidate.commentId !== commentId || candidate.wallet !== wallet,
  );
  if (reaction) reactions.push({ commentId, wallet, reaction });

  const likeDelta =
    (reaction === "like" ? 1 : 0) - (previous?.reaction === "like" ? 1 : 0);
  const dislikeDelta =
    (reaction === "dislike" ? 1 : 0) -
    (previous?.reaction === "dislike" ? 1 : 0);
  return {
    ...state,
    reactions,
    comments: state.comments.map((candidate) =>
      candidate.id === commentId
        ? {
            ...candidate,
            likeCount: Math.max(0, candidate.likeCount + likeDelta),
            dislikeCount: Math.max(0, candidate.dislikeCount + dislikeDelta),
          }
        : candidate,
    ),
    routes: updateRoute(state, comment.routeId, (route) => ({
      ...route,
      likeCount: Math.max(0, route.likeCount + likeDelta),
    })),
  };
}
