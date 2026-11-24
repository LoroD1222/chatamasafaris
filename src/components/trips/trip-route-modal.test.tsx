import { fireEvent, render, screen } from "@testing-library/react";
import { vi, describe, expect, it } from "vitest";

import { TripRouteModal } from "./trip-route-modal";

vi.mock("@/components/trips/trip-route-map", () => ({
  TripRouteMap: () => <div data-testid="route-map" />,
}));

const stops = [
  {
    id: "day-1",
    dayLabel: "Day 1",
    markerLabel: "1",
    name: "Arusha",
    description: "Meet your guide in Arusha.",
    accommodation: "Legendary Lodge",
    activityImage: { url: "/activity-day-1.jpg", alt: "Arusha activity" },
    latitude: -3.3869,
    longitude: 36.683,
  },
  {
    id: "day-2",
    dayLabel: "Day 2",
    markerLabel: "2",
    name: "Tarangire National Park",
    description: "Game drive among baobabs.",
    accommodation: "Tarangire Treetops",
    latitude: -3.835,
    longitude: 36,
  },
];

describe("TripRouteModal", () => {
  it("shows stop details, switches days, and closes with Escape", () => {
    const onOpenChange = vi.fn();
    const onStopSelect = vi.fn();
    render(<TripRouteModal open onOpenChange={onOpenChange} stops={stops} activeStopId="day-1" onStopSelect={onStopSelect} activityImageFallbacks={[{ src: "/fallback.jpg", alt: "Fallback activity" }]} />);

    expect(screen.getByRole("dialog")).toHaveTextContent("Legendary Lodge");
    expect(screen.getByText("-3.38690, 36.68300")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Arusha activity" })).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Day 2: Tarangire National Park" }));
    expect(onStopSelect).toHaveBeenCalledWith("day-2");

    fireEvent.keyDown(document, { key: "Escape" });
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});
