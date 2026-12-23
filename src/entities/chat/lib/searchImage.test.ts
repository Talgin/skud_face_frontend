import { expect, it } from "vitest";
import { searchImageUrl } from "./searchImage";

it("addresses a found picture with an escaped id", () => {
  expect(searchImageUrl("face:a/b.jpg", "thumb")).toBe(
    "/api/search/events/face%3Aa%2Fb.jpg/thumb",
  );
  expect(searchImageUrl("x", "annotated")).toBe(
    "/api/search/events/x/frame?annotate=1",
  );
});
