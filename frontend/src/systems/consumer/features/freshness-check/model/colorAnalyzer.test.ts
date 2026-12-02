import { describe, expect, it } from "vitest";
import { classifyIndicatorAgainstReferences } from "./colorAnalyzer";

const daylightRefs = {
  green: { r: 78, g: 162, b: 42 },
  yellow: { r: 245, g: 196, b: 22 },
  red: { r: 224, g: 24, b: 28 }
};

describe("colorAnalyzer (CIELAB + CIEDE2000)", () => {
  it("classifies green, yellow, and red accurately in daylight", () => {
    expect(classifyIndicatorAgainstReferences({ r: 82, g: 158, b: 45 }, daylightRefs).status).toBe("green");
    expect(classifyIndicatorAgainstReferences({ r: 240, g: 190, b: 30 }, daylightRefs).status).toBe("yellow");
    expect(classifyIndicatorAgainstReferences({ r: 218, g: 30, b: 32 }, daylightRefs).status).toBe("red");
  });

  it("cancels warm ambient lighting shift using photographed reference swatches", () => {
    const warmShift = (c: { r: number; g: number; b: number }) => ({
      r: Math.min(255, Math.round(c.r * 1.12)),
      g: Math.min(255, Math.round(c.g * 1.02)),
      b: Math.round(c.b * 0.72)
    });
    const warmRefs = {
      green: warmShift(daylightRefs.green),
      yellow: warmShift(daylightRefs.yellow),
      red: warmShift(daylightRefs.red)
    };
    const warmGreenIndicator = warmShift({ r: 80, g: 160, b: 44 });
    const result = classifyIndicatorAgainstReferences(warmGreenIndicator, warmRefs);
    expect(result.status).toBe("green");
    expect(result.confidence).toBeGreaterThan(0.6);
  });

  it("returns inconclusive for dark / ambiguous photo", () => {
    const result = classifyIndicatorAgainstReferences(
      { r: 15, g: 15, b: 15 },
      {
        green: { r: 12, g: 18, b: 12 },
        yellow: { r: 18, g: 17, b: 10 },
        red: { r: 19, g: 12, b: 12 }
      }
    );
    expect(result.status).toBe("inconclusive");
  });
});
