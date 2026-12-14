import { describe, expect, it } from "vitest";
import { cameraFraming } from "../src/scene/runtime/camera-views";

describe("camera view framing", () => {
  it.each([
    [1440, 800],
    [390, 500],
    [320, 420]
  ])("keeps close, medium and full views distinct at %ix%i", (width, height) => {
    const close = cameraFraming("close", width, height);
    const medium = cameraFraming("medium", width, height);
    const full = cameraFraming("full", width, height);
    expect(close.distance).toBeLessThan(medium.distance);
    expect(medium.distance).toBeLessThan(full.distance);
    expect(close.focusZ).toBeGreaterThan(medium.focusZ);
    expect(medium.focusZ).toBeGreaterThan(full.focusZ);
  });

  it("pulls the full view back in portrait so the entire workplane fits", () => {
    const landscape = cameraFraming("full", 1000, 700);
    const portrait = cameraFraming("full", 390, 700);
    expect(portrait.distance).toBeGreaterThan(landscape.distance);
    const visibleWidth = portrait.distance * 2 * Math.tan((38 * Math.PI) / 360) * (390 / 700);
    expect(visibleWidth).toBeGreaterThan(16.8);
  });
});
