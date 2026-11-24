import { describe, expect, it } from "vitest";

import { createFallbackRouteStops, type TripDetail } from "./trip-data";

function itineraryDay(dayNumber: number, title: string, description = "", activities: string[] = []): TripDetail["itinerary"][number] {
  return {
    key: `day-${dayNumber}`,
    dayNumber,
    title,
    description,
    activities,
    meals: [],
    activityImage: null,
    accommodation: `${title} accommodation`,
    accommodationImage: null,
  };
}

describe("createFallbackRouteStops", () => {
  it("uses distinct, real locations for a safari itinerary", () => {
    const stops = createFallbackRouteStops([
      itineraryDay(1, "Arrival and Legendary Lodge", "Transfer from Kilimanjaro International Airport to Arusha.", ["Private transfer to Arusha"]),
      itineraryDay(2, "Charter Flight to Northern Serengeti", "Explore the Mara River area."),
      itineraryDay(3, "Flight to Western Serengeti", "Arrive at Grumeti."),
      itineraryDay(4, "Southern Serengeti Cultural Experience", "Visit Mwiba Lodge."),
    ]);

    expect(stops.map((stop) => stop.name)).toEqual([
      "Arusha",
      "Northern Serengeti",
      "Western Serengeti",
      "Southern Serengeti",
    ]);
    expect(new Set(stops.map((stop) => `${stop.latitude},${stop.longitude}`)).size).toBe(4);
  });

  it("resolves Kilimanjaro climbing stages instead of repeating the mountain", () => {
    const stops = createFallbackRouteStops([
      itineraryDay(1, "Machame Gate to Machame Camp"),
      itineraryDay(2, "Machame Camp to Shira Plateau"),
      itineraryDay(3, "Shira to Barranco Camp"),
      itineraryDay(4, "Barafu Camp to Uhuru Peak and Mweka Gate"),
    ]);

    expect(stops.map((stop) => stop.name)).toEqual(["Machame Camp", "Shira Plateau", "Barranco Camp", "Uhuru Peak"]);
  });

  it("maps Zanzibar and combination itinerary days to their actual stops", () => {
    const stops = createFallbackRouteStops([
      itineraryDay(1, "Full-Day Safari Blue Trip", "Sail through Menai Bay."),
      itineraryDay(2, "Mnemba Island Dolphins and Snorkelling"),
      itineraryDay(3, "Jozani Forest and The Rock Restaurant"),
      itineraryDay(4, "Transfer to Zanzibar Airport"),
      itineraryDay(5, "Flight to Central Serengeti"),
    ]);

    expect(stops.map((stop) => stop.name)).toEqual([
      "Menai Bay",
      "Mnemba Island",
      "Jozani Forest",
      "Zanzibar Airport",
      "Central Serengeti",
    ]);
    expect(stops.every((stop, index) => stop.markerLabel === String(index + 1))).toBe(true);
  });

  it("covers the distinctive stops in the published Kilimanjaro and remote-parks tours", () => {
    const stops = createFallbackRouteStops([
      itineraryDay(1, "Arrival – Moshi"),
      itineraryDay(2, "Kilimanjaro Day Hike", "Hike the West Kilimanjaro Moru pit."),
      itineraryDay(3, "Oldonyo Lengai Night Climb"),
      itineraryDay(4, "Fly to Rubondo Island National Park"),
      itineraryDay(5, "Fly to Mahale Mountains National Park"),
    ]);

    expect(stops.map((stop) => stop.name)).toEqual([
      "Moshi",
      "West Kilimanjaro",
      "Ol Doinyo Lengai",
      "Rubondo Island National Park",
      "Mahale Mountains National Park",
    ]);
  });
});
