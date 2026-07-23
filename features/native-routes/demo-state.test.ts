import { describe, expect, it } from "vitest";

import {
  addDemoNativeRouteComment,
  deleteDemoNativeRouteComment,
  finalizeDemoNativeRoute,
  initialNativeRouteDemoState,
  reportDemoNativeRouteComment,
  setDemoNativeRouteCommentReaction,
  verifyDemoNativeRoute,
} from "./demo-state";

describe("Native Route local demonstration rules", () => {
  it("blocks self and duplicate verification", () => {
    const route = initialNativeRouteDemoState.routes.find(
      (candidate) => candidate.status === "pending",
    )!;
    expect(() =>
      verifyDemoNativeRoute(
        initialNativeRouteDemoState,
        route.id,
        route.submitterWallet,
        "confirm",
      ),
    ).toThrow(/cannot verify/);
    const verified = verifyDemoNativeRoute(
      initialNativeRouteDemoState,
      route.id,
      "IndependentDemoWallet",
      "confirm",
    );
    expect(() =>
      verifyDemoNativeRoute(
        verified,
        route.id,
        "IndependentDemoWallet",
        "challenge",
      ),
    ).toThrow(/already verified/);
  });

  it("blocks early finalization and finalizes after three voters", () => {
    const route = initialNativeRouteDemoState.routes.find(
      (candidate) => candidate.status === "pending",
    )!;
    expect(() =>
      finalizeDemoNativeRoute(initialNativeRouteDemoState, route.id),
    ).toThrow(/three independent/);
    let state = initialNativeRouteDemoState;
    for (const wallet of ["VerifierA", "VerifierB", "VerifierC"]) {
      state = verifyDemoNativeRoute(state, route.id, wallet, "confirm");
    }
    state = finalizeDemoNativeRoute(state, route.id);
    expect(
      state.routes.find((candidate) => candidate.id === route.id)?.status,
    ).toBe("verified");
  });

  it("validates comments, reactions, self-like, and deletion ownership", () => {
    const route = initialNativeRouteDemoState.routes[0]!;
    const withComment = addDemoNativeRouteComment(
      initialNativeRouteDemoState,
      route.id,
      "CommentWallet",
      "Useful local context",
      null,
      Date.parse("2026-07-20T00:00:00.000Z"),
    );
    const comment = withComment.comments[0]!;
    expect(() =>
      setDemoNativeRouteCommentReaction(
        withComment,
        comment.id,
        "CommentWallet",
        "like",
      ),
    ).toThrow(/cannot like/);
    const liked = setDemoNativeRouteCommentReaction(
      withComment,
      comment.id,
      "ReaderWallet",
      "like",
    );
    expect(liked.comments[0]?.likeCount).toBe(1);
    expect(
      liked.routes.find((candidate) => candidate.id === route.id)?.likeCount,
    ).toBe(route.likeCount + 1);
    const disliked = setDemoNativeRouteCommentReaction(
      liked,
      comment.id,
      "ReaderWallet",
      "dislike",
    );
    expect(disliked.comments[0]).toMatchObject({
      likeCount: 0,
      dislikeCount: 1,
    });
    const removed = setDemoNativeRouteCommentReaction(
      disliked,
      comment.id,
      "ReaderWallet",
      null,
    );
    expect(removed.comments[0]).toMatchObject({
      likeCount: 0,
      dislikeCount: 0,
    });
    expect(() =>
      deleteDemoNativeRouteComment(disliked, comment.id, "OtherWallet"),
    ).toThrow(/Only the comment author/);
    const deleted = deleteDemoNativeRouteComment(
      disliked,
      comment.id,
      "CommentWallet",
    );
    expect(deleted.comments[0]?.body).toBe("[deleted]");
    expect(
      deleted.routes.find((candidate) => candidate.id === route.id),
    ).toMatchObject({
      commentCount: route.commentCount,
      likeCount: route.likeCount,
    });
    expect(() =>
      setDemoNativeRouteCommentReaction(
        deleted,
        comment.id,
        "ReaderWallet",
        "like",
      ),
    ).toThrow(/no longer available/);
  });

  it("enforces comment validation, cooldown, and one report per wallet", () => {
    const route = initialNativeRouteDemoState.routes[0]!;
    expect(() =>
      addDemoNativeRouteComment(
        initialNativeRouteDemoState,
        route.id,
        "CommentWallet",
        "   ",
      ),
    ).toThrow();
    expect(() =>
      addDemoNativeRouteComment(
        initialNativeRouteDemoState,
        route.id,
        "CommentWallet",
        "x".repeat(301),
      ),
    ).toThrow();

    const first = addDemoNativeRouteComment(
      initialNativeRouteDemoState,
      route.id,
      "CommentWallet",
      "First useful note",
      null,
      1_000_000,
    );
    expect(() =>
      addDemoNativeRouteComment(
        first,
        route.id,
        "CommentWallet",
        "Too soon",
        null,
        1_005_000,
      ),
    ).toThrow(/Wait a few seconds/);

    const comment = first.comments[0]!;
    const reported = reportDemoNativeRouteComment(
      first,
      comment.id,
      "ReporterWallet",
    );
    expect(() =>
      reportDemoNativeRouteComment(reported, comment.id, "ReporterWallet"),
    ).toThrow(/already reported/);
  });

  it("allows route or point comments and rejects cross-route point targets", () => {
    const route = initialNativeRouteDemoState.routes[0]!;
    const point = route.routePoints[1]!;
    const targeted = addDemoNativeRouteComment(
      initialNativeRouteDemoState,
      route.id,
      "PointCommentWallet",
      "This turn is easy to miss.",
      point.id,
      2_000_000,
    );
    expect(targeted.comments[0]).toMatchObject({
      routeId: route.id,
      targetPointId: point.id,
    });
    expect(() =>
      addDemoNativeRouteComment(
        initialNativeRouteDemoState,
        route.id,
        "PointCommentWallet",
        "Wrong route point",
        initialNativeRouteDemoState.routes[1]!.routePoints[0]!.id,
        2_000_000,
      ),
    ).toThrow(/does not belong/);
  });

  it("does not turn waypoint-comment likes into route verification", () => {
    const route = initialNativeRouteDemoState.routes.find(
      (candidate) => candidate.status === "pending",
    )!;
    const point = route.routePoints[1]!;
    const withComment = addDemoNativeRouteComment(
      initialNativeRouteDemoState,
      route.id,
      "PointCommentAuthor",
      "Helpful point context",
      point.id,
      3_000_000,
    );
    const liked = setDemoNativeRouteCommentReaction(
      withComment,
      withComment.comments[0]!.id,
      "IndependentReader",
      "like",
    );
    expect(
      liked.routes.find((candidate) => candidate.id === route.id),
    ).toMatchObject({
      status: "pending",
      confirmationCount: route.confirmationCount,
      challengeCount: route.challengeCount,
    });
  });
});
