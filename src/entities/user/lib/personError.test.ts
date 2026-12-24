import { describe, expect, it } from "vitest";
import { personErrorMessage } from "./personError";

describe("personErrorMessage", () => {
  it("explains a card number that is taken", () => {
    expect(
      personErrorMessage({ status: 409, data: { detail: "duplicate" } }),
    ).toMatch(/номером карты уже есть/);
  });

  it("tells an account without an organization from a missing right", () => {
    expect(
      personErrorMessage({ status: 403, data: { detail: "No organization" } }),
    ).toMatch(/не привязана к организации/);
    expect(
      personErrorMessage({
        status: 403,
        data: { detail: "Operation not permitted" },
      }),
    ).toMatch(/Недостаточно прав/);
  });

  it("leaves other errors as they are", () => {
    expect(personErrorMessage(undefined)).toBeNull();
    expect(
      personErrorMessage({ status: 422, data: { detail: "No face found" } }),
    ).toBe("No face found");
  });
});
