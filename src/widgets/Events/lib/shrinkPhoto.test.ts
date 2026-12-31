import { expect, it } from "vitest";
import { fitInside } from "./shrinkPhoto";

it("makes a big photo fit and leaves a small one alone", () => {
  expect(fitInside(4000, 3000)).toEqual({ width: 1600, height: 1200 });
  expect(fitInside(3000, 4000)).toEqual({ width: 1200, height: 1600 });
  expect(fitInside(320, 240)).toEqual({ width: 320, height: 240 });
});
