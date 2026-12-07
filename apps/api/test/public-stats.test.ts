import { describe, expect, it } from "vitest";

import { countsFromGroups } from "@animal-helper/event-store";

import {
  clientAddressFromHeaders,
  daysInService,
  loadPublicStatsConfig,
  normalizeClientAddress,
} from "../src/public-stats.js";

describe("public stats configuration", () => {
  it("counts calendar days from the configured start date", () => {
    expect(
      daysInService(
        new Date("2026-12-01T00:00:00.000Z"),
        new Date("2026-12-07T23:00:00.000Z"),
      ),
    ).toBe(7);
    expect(
      daysInService(
        new Date("2026-12-08T00:00:00.000Z"),
        new Date("2026-12-07T00:00:00.000Z"),
      ),
    ).toBe(0);
  });

  it("normalizes the platform client address and ignores other names", () => {
    expect(normalizeClientAddress(" ::FFFF:203.0.113.8 ")).toBe("203.0.113.8");
    expect(
      clientAddressFromHeaders({
        get: (name) =>
          name === "x-vercel-forwarded-for"
            ? "2001:db8::1, 198.51.100.1"
            : "203.0.113.9",
      }),
    ).toBe("2001:db8::1");
    expect(
      loadPublicStatsConfig({
        PUBLIC_STATS_SINCE: "2026-12-01",
        PUBLIC_STATS_CLIENTS: "203.0.113.8, 2001:db8::1",
      }),
    ).toMatchObject({
      since: new Date("2026-12-01T00:00:00.000Z"),
      limitPerMinute: 30,
    });
    expect(loadPublicStatsConfig({})).toBeUndefined();
    expect(() =>
      loadPublicStatsConfig({
        PUBLIC_STATS_SINCE: "2026-02-31",
        PUBLIC_STATS_CLIENTS: "203.0.113.8",
      }),
    ).toThrow(/real calendar date/);
  });

  it("keeps only the three submitted situation totals", () => {
    expect(
      countsFromGroups([
        { situation_type: "injured", total: 3 },
        { situation_type: "stray", total: 1 },
        { situation_type: "cruelty", total: 2 },
        { situation_type: "other", total: 9 },
        { situation_type: null, total: 4 },
      ]),
    ).toEqual({ injured: 3, stray: 1, cruelty: 2 });
  });
});
