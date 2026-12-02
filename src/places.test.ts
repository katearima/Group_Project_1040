import { describe, expect, test } from "bun:test";
import {
  distanceKm,
  formatAreaLabel,
  nearestPreset,
  placeNamed,
  roundCoord,
} from "../frontend/src/state/places.ts";

describe("places map helpers", () => {
  test("roundCoord rounds to 3 decimal places (~110 m)", () => {
    expect(roundCoord(42.3601876)).toBe(42.36);
    expect(roundCoord(-71.094289)).toBe(-71.094);
    expect(roundCoord(40.71284)).toBe(40.713);
  });

  test("nearestPreset uses bounded Voronoi across overlapping campuses and squares", () => {
    const mit = placeNamed("MIT campus")!;
    const kendall = placeNamed("Kendall Square")!;
    const harvard = placeNamed("Harvard campus")!;
    const harvardSq = placeNamed("Harvard Square")!;

    // Closer to MIT than Kendall Square (~100 m west of MIT center) → MIT campus.
    expect(nearestPreset(mit.latitude, mit.longitude - 0.001)?.name).toBe("MIT campus");
    // Closer to Kendall Square (~100 m east of Kendall center) → Kendall Square.
    expect(nearestPreset(kendall.latitude, kendall.longitude + 0.001)?.name).toBe("Kendall Square");
    // Midpoint between Harvard campus and Harvard Square picks the nearer one cleanly.
    expect(nearestPreset(harvard.latitude + 0.0005, harvard.longitude)?.name).toBe("Harvard campus");
    expect(nearestPreset(harvardSq.latitude - 0.0005, harvardSq.longitude)?.name).toBe("Harvard Square");

    // Larger town radius (~1.0 km from Waltham center) still snaps to Waltham.
    const waltham = placeNamed("Waltham")!;
    expect(distanceKm(waltham.latitude + 0.008, waltham.longitude, waltham.latitude, waltham.longitude)).toBeLessThan(1.5);
    expect(nearestPreset(waltham.latitude + 0.008, waltham.longitude)?.name).toBe("Waltham");

    // Far outside Boston (e.g. NYC) returns undefined.
    expect(nearestPreset(40.7128, -74.006)).toBeUndefined();
  });

  test("formatAreaLabel extracts neighborhood and city without street numbers", () => {
    expect(
      formatAreaLabel(
        {
          house_number: "77",
          road: "Massachusetts Avenue",
          neighbourhood: "Area 2 / MIT",
          city: "Cambridge",
          state: "Massachusetts",
        },
        "77 Massachusetts Avenue, Cambridge, MA",
      ),
    ).toBe("Area 2 / MIT, Cambridge");

    expect(
      formatAreaLabel(
        {
          suburb: "Williamsburg",
          city: "New York",
          state: "New York",
        },
        "Williamsburg, Brooklyn, NY",
      ),
    ).toBe("Williamsburg, New York");

    expect(
      formatAreaLabel(
        {
          island: "Oahu",
          state: "Hawaii",
          country: "United States",
        },
        "Oahu, Hawaii, United States",
      ),
    ).toBe("Oahu, Hawaii");

    // Numeric street-address fallbacks are stripped when no structured area fields exist.
    expect(formatAreaLabel(undefined, "123 Main Street, Boston")).toBe("");
    expect(formatAreaLabel(undefined, "SoHo, New York")).toBe("SoHo");
  });
});
