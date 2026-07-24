import { describe, expect, it } from "vitest";

import { guidanceReducer, initialGuidanceState } from "./guidance-reducer";

describe("foreground guidance state machine", () => {
  it("starts explicitly, reaches the route, advances, and completes", () => {
    const started = guidanceReducer(initialGuidanceState, {
      type: "GUIDANCE_STARTED",
    });
    expect(started).toMatchObject({
      phase: "travelling-to-route-start",
      nextPointIndex: 0,
    });
    const following = guidanceReducer(started, {
      type: "ROUTE_START_REACHED",
    });
    expect(following).toMatchObject({
      phase: "following-community-route",
      nextPointIndex: 1,
    });
    expect(
      guidanceReducer(following, {
        type: "WAYPOINT_REACHED",
        pointIndex: 1,
      }).nextPointIndex,
    ).toBe(2);
    expect(guidanceReducer(following, { type: "COMPLETED" }).phase).toBe(
      "completed",
    );
  });

  it("never replaces a route automatically when off-route", () => {
    const offRoute = guidanceReducer(
      guidanceReducer(initialGuidanceState, { type: "GUIDANCE_STARTED" }),
      { type: "OFF_ROUTE_DETECTED" },
    );
    expect(offRoute.phase).toBe("off-route");
    expect(offRoute.message).toBe(
      "You appear to have left the selected community route.",
    );
    expect(
      guidanceReducer(offRoute, { type: "CONTINUE_WITHOUT_GUIDANCE" }).phase,
    ).toBe("paused");
    expect(
      guidanceReducer(offRoute, { type: "ALTERNATIVE_REQUESTED" }),
    ).toEqual(initialGuidanceState);
  });

  it("stop returns to a clean idle state", () => {
    const started = guidanceReducer(initialGuidanceState, {
      type: "GUIDANCE_STARTED",
    });
    expect(guidanceReducer(started, { type: "STOPPED" })).toEqual(
      initialGuidanceState,
    );
  });

  it("requires three consecutive confident samples before off-route", () => {
    const following = guidanceReducer(
      guidanceReducer(initialGuidanceState, { type: "GUIDANCE_STARTED" }),
      { type: "ROUTE_START_REACHED" },
    );
    const one = guidanceReducer(following, {
      type: "OFF_ROUTE_SAMPLE",
      confident: true,
    });
    const reset = guidanceReducer(one, {
      type: "OFF_ROUTE_SAMPLE",
      confident: false,
    });
    expect(reset.offRouteConfidenceCount).toBe(0);
    const two = guidanceReducer(
      guidanceReducer(reset, {
        type: "OFF_ROUTE_SAMPLE",
        confident: true,
      }),
      { type: "OFF_ROUTE_SAMPLE", confident: true },
    );
    expect(two.phase).toBe("following-community-route");
    expect(
      guidanceReducer(two, {
        type: "OFF_ROUTE_SAMPLE",
        confident: true,
      }).phase,
    ).toBe("off-route");
  });
});
