import { describe, expect, it } from "vitest";
import { boxPercent, toFrameBox } from "./frameBox";

describe("toFrameBox", () => {
  it("reads PPE / plate / journal boxes", () => {
    expect(toFrameBox([1348, 504, 1575, 1026])).toEqual([
      1348, 504, 1575, 1026,
    ]);
  });

  it("reads live face events (x, y, w, h)", () => {
    expect(toFrameBox({ x: 1009, y: 865, w: 89, h: 99 })).toEqual([
      1009, 865, 1098, 964,
    ]);
  });

  it("ignores missing or empty boxes", () => {
    expect(toFrameBox(undefined)).toBeNull();
    expect(toFrameBox({ x: 0, y: 0, w: 0, h: 0 })).toBeNull();
    expect(toFrameBox([10, 10, 5, 20])).toBeNull();
    expect(toFrameBox(["1", 2, 3, 4])).toBeNull();
  });
});

describe("boxPercent", () => {
  it("places the box relative to the frame size", () => {
    const p = boxPercent([960, 540, 1920, 1080], 1920, 1080);
    expect(p).toEqual({ left: 50, top: 50, width: 50, height: 50 });
  });

  it("clips a box that runs past the edge", () => {
    expect(boxPercent([1800, 1000, 2000, 1200], 1920, 1080)).toEqual({
      left: 93.75,
      top: (1000 / 1080) * 100,
      width: 6.25,
      height: (80 / 1080) * 100,
    });
  });

  it("draws nothing for a box outside the frame or an unknown frame size", () => {
    expect(boxPercent([2000, 0, 2100, 10], 1920, 1080)).toBeNull();
    expect(boxPercent([0, 0, 10, 10], 0, 0)).toBeNull();
  });
});
