import { describe, expect, test } from "bun:test";
import {
  distanceKm,
  estimateAreaRadiusMeters,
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
    const waltham = placeNamed("Waltham")!;

    // Closer to MIT than Kendall Square → MIT campus; closer to Kendall → Kendall Square.
    expect(nearestPreset(mit.latitude, mit.longitude - 0.001)?.name).toBe("MIT campus");
    expect(nearestPreset(kendall.latitude, kendall.longitude + 0.001)?.name).toBe("Kendall Square");
    // Closer to Harvard campus vs Harvard Square splits cleanly at the midpoint.
    expect(nearestPreset(harvard.latitude + 0.0005, harvard.longitude)?.name).toBe("Harvard campus");
    expect(nearestPreset(harvardSq.latitude - 0.0005, harvardSq.longitude)?.name).toBe("Harvard Square");

    // Larger town radius (~1 km from Waltham center) → Waltham.
    expect(distanceKm(waltham.latitude + 0.008, waltham.longitude, waltham.latitude, waltham.longitude)).toBeLessThan(1.5);
    expect(nearestPreset(waltham.latitude + 0.008, waltham.longitude)?.name).toBe("Waltham");

    // Far outside Boston (e.g. NYC) returns undefined.
    expect(nearestPreset(40.7128, -74.006)).toBeUndefined();
  });

  test("estimateAreaRadiusMeters scales area circle by displayed specificity", () => {
    expect(estimateAreaRadiusMeters({ neighbourhood: "SoHo", city: "New York" })).toBe(650);
    expect(
      estimateAreaRadiusMeters({ city: "Austin", state: "Texas" }, ["30.1", "30.45", "-97.9", "-97.6"]),
    ).toBeGreaterThanOrEqual(2000);
    expect(
      estimateAreaRadiusMeters({ island: "Oahu", state: "Hawaii" }, ["21.25", "21.71", "-158.28", "-157.65"]),
    ).toBeGreaterThanOrEqual(5000);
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
