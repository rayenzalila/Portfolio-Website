import { describe, expect, it } from "vitest";
import { formatRange, layoutGraph, shortHash } from ".";

describe("shortHash", () => {
  it("is 7 hex chars and deterministic", () => {
    const a = shortHash("Frontend Development Intern @ Freeness.tn");
    expect(a).toMatch(/^[0-9a-f]{7}$/);
    expect(shortHash("Frontend Development Intern @ Freeness.tn")).toBe(a);
    expect(shortHash("OCVP Marketing @ AIESEC Hadrumet")).not.toBe(a);
  });
});

describe("layoutGraph", () => {
  // freeness, freeness, aiesec, aiesec, aiesec, main — the real timeline shape.
  const rows = layoutGraph([1, 1, 2, 2, 2, 0], 3);

  it("main runs the whole height with a tip ring on top", () => {
    expect(rows[0]!.lanes[0]).toEqual({ top: false, bottom: true, dot: "tip" });
    expect(rows[3]!.lanes[0]).toEqual({ top: true, bottom: true, dot: null });
    expect(rows[5]!.lanes[0]).toEqual({ top: true, bottom: false, dot: "commit" });
  });

  it("branches start at their newest commit and fork off main's commit", () => {
    expect(rows[0]!.lanes[1]).toEqual({ top: false, bottom: true, dot: "commit" });
    expect(rows[0]!.lanes[2]).toEqual({ top: false, bottom: false, dot: null });
    expect(rows[2]!.lanes[2]).toEqual({ top: false, bottom: true, dot: "commit" });
    expect(rows[2]!.lanes[1]).toEqual({ top: true, bottom: true, dot: null });
    expect(rows[5]!.lanes[1]).toEqual({ top: true, bottom: false, dot: null });
    expect(rows[5]!.fork).toBe(2);
    expect(rows.slice(0, 5).every((r) => r.fork === null)).toBe(true);
  });

  it("no main commit: forks happen on the last row", () => {
    const g = layoutGraph([1, 2], 3);
    expect(g[1]!.fork).toBe(2);
    expect(g[1]!.lanes[0]).toEqual({ top: true, bottom: false, dot: null });
  });
});

describe("formatRange", () => {
  it("formats like the mockup", () => {
    expect(formatRange("2026-10", null, "en", "now")).toBe("Oct 2026 → now");
    expect(formatRange("2026-06", "2026-09", "en", "now")).toBe("Jun 2026 → Sep 2026");
    expect(formatRange("2025-08", "2025-10", "en", "now")).toBe("Aug 2025 → Oct 2025");
    expect(formatRange("2025-12", "2026-02", "en", "now")).toBe("Dec 2025 → Feb 2026");
    expect(formatRange("2024", "2027-06", "en", "now")).toBe("2024 → 2027");
  });
  it("uses French month names", () => {
    expect(formatRange("2026-06", "2026-09", "fr", "auj.")).toBe("juin 2026 → sept. 2026");
    expect(formatRange("2025-08", "2025-10", "fr", "auj.")).toBe("août 2025 → oct. 2025");
  });
});
