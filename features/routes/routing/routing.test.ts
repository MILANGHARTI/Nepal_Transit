import { describe, expect, it } from "vitest";

import {
  satdobatoKingsCollegeDestination,
  satdobatoKingsCollegeImportantPoints,
  satdobatoKingsCollegeRoadPath,
} from "../fixtures/satdobato-kings-college";
import { fixtureRoadPathForRequest } from "./fixture-routes-provider";
import {
  normalizeCommunityTravelMode,
  routeBounds,
  stripUnsafeRouteInstruction,
} from "./route-normalization";

const request = (mode: "walking" | "bicycle" | "motorbike" | "car") => ({
  routeId: "satdobato-kings-college",
  origin: satdobatoKingsCollegeImportantPoints[0]!,
  destination: satdobatoKingsCollegeImportantPoints.at(-1)!,
  intermediates: satdobatoKingsCollegeImportantPoints.slice(1, -1),
  mode,
});

describe("road-routing normalization", () => {
  it("maps supported modes and uses an explicit Nepal motorbike approximation", () => {
    expect(normalizeCommunityTravelMode("motorbike").warning).toContain(
      "driving-road route",
    );
    expect(normalizeCommunityTravelMode("microbus")).toMatchObject({
      mode: "car",
    });
  });

  it("calculates complete route bounds and strips unsafe formatted text", () => {
    expect(
      routeBounds([
        [85.3, 27.7],
        [85.4, 27.6],
        [85.35, 27.8],
      ]),
    ).toEqual({
      southWest: [85.3, 27.6],
      northEast: [85.4, 27.8],
    });
    expect(
      stripUnsafeRouteInstruction(
        "<b>Turn right</b> &amp; javascript:continue",
      ),
    ).toBe("Turn right & continue");
  });
});

describe("Satdobato to King's College road fixture", () => {
  it("contains a legitimate road path and ordered text guidance", () => {
    expect(satdobatoKingsCollegeRoadPath.path.length).toBeGreaterThan(
      satdobatoKingsCollegeImportantPoints.length,
    );
    expect(satdobatoKingsCollegeRoadPath.legs[0]?.steps.length).toBeGreaterThan(
      3,
    );
    expect(satdobatoKingsCollegeRoadPath.guidanceLabel).toContain(
      "demonstration route",
    );
    expect(satdobatoKingsCollegeRoadPath.provider).toBe("fixture-osrm");
  });

  it("does not invent the externally unresolved Google Place ID", () => {
    expect(satdobatoKingsCollegeDestination.locality).toContain("Babarmahal");
    expect(satdobatoKingsCollegeDestination.googlePlaceId).toBeNull();
    expect(satdobatoKingsCollegeDestination.googlePlaceIdVerified).toBe(false);
    expect(satdobatoKingsCollegeDestination.verificationNote).toContain(
      "No identifier is invented",
    );
  });

  it("uses the road fixture only for a compatible request", () => {
    expect(fixtureRoadPathForRequest(request("car"))?.path.length).toBe(
      satdobatoKingsCollegeRoadPath.path.length,
    );
    expect(fixtureRoadPathForRequest(request("walking"))).toBeNull();
    expect(
      fixtureRoadPathForRequest(request("motorbike"))?.warnings[0],
    ).toContain("Motorbike-specific routing is unavailable");
    expect(
      fixtureRoadPathForRequest({
        ...request("car"),
        origin: {
          ...request("car").origin,
          coordinates: [84, 28] as [number, number],
        },
      }),
    ).toBeNull();
  });
});
