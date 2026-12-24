import { describe, expect, it } from "vitest";
import { accountErrorMessage } from "./accountError";

describe("accountErrorMessage", () => {
  it("explains that you cannot switch off your own account", () => {
    expect(
      accountErrorMessage({ status: 400, data: { detail: "own account" } }),
    ).toMatch(/свою учётную запись/);
  });

  it("leaves other errors as they are", () => {
    expect(accountErrorMessage(undefined)).toBeNull();
    expect(accountErrorMessage({ status: 404, data: { detail: "Gone" } })).toBe(
      "Gone",
    );
  });
});
