import { describe, expect, it } from "vitest";
import { isKnownRoute as isKnown } from ".";

describe("proxy 404 routing", () => {
  it("knows every page route", () => {
    for (const path of [
      "/en",
      "/fr/",
      "/en/cv",
      "/fr/work/freeness",
      "/en/work/bi-pipeline/",
      "/en/opengraph-image/card",
      "/fr/work/unilane/opengraph-image/card",
      "/en/segfault",
    ]) {
      expect(isKnown(path), path).toBe(true);
    }
  });

  it("sends everything else to the segfault page", () => {
    for (const path of [
      "/en/xyz",
      "/fr/work",
      "/en/work/nope",
      "/en/work/freeness/extra",
      "/en/cv/old",
      "/en/work/%E0%A4%A",
    ]) {
      expect(isKnown(path), path).toBe(false);
    }
  });
});
