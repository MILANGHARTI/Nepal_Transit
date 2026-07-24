// @vitest-environment jsdom

import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { DemoDataWarning } from "@/components/ui/demo-data-warning";
import { demoRoutes } from "@/features/routes/fixtures";

import { RouteCard } from "./route-card";
import { RouteDirectionsPanel } from "../maps/route-directions-panel";
import { StopList } from "./stop-list";

describe("public route components", () => {
  const route = demoRoutes[0]!;

  it("renders the route list card for disconnected browsing", () => {
    render(<RouteCard route={route} />);

    expect(
      screen.getByRole("link", { name: /Ratnapark.*Koteshwor/ }),
    ).toHaveAttribute("href", "/routes/ratnapark-koteshwor");
    expect(screen.getByText("NPR 35")).toBeInTheDocument();
    expect(screen.getByText("Demo route")).toBeInTheDocument();
  });

  it("renders ordered route-detail stops", () => {
    render(<StopList stops={route.stops} color={route.color} />);

    const list = screen.getByRole("list", { name: "Ordered route stops" });
    expect(list.children).toHaveLength(5);
    expect(screen.getByText("Putalisadak")).toBeInTheDocument();
    expect(screen.getByText("Koteshwor")).toBeInTheDocument();
  });

  it("always labels demonstration data and authority status", () => {
    render(<DemoDataWarning />);
    expect(screen.getByText("Demonstration data only.")).toBeInTheDocument();
    expect(
      screen.getByText(/not an official transportation authority/),
    ).toBeInTheDocument();
  });

  it("keeps detailed road directions keyboard-collapsible", () => {
    const guidedRoute = demoRoutes.find(
      (candidate) => candidate.id === "satdobato-kings-college",
    );
    expect(guidedRoute?.roadGuidance).toBeTruthy();
    render(
      <RouteDirectionsPanel
        origin={guidedRoute!.origin}
        destination={guidedRoute!.destination}
        mode="car"
        routing={{
          status: "ready",
          path: guidedRoute!.roadGuidance!,
          message: "Guidance ready.",
        }}
      />,
    );
    const summary = screen.getByText("Ordered directions");
    expect(summary.tagName).toBe("SUMMARY");
    expect(summary.closest("details")).toHaveAttribute("open");
  });
});
