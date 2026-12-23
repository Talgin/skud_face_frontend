import { type Page, expect, test } from "@playwright/test";
import { RUN, type Role, Watcher, creds, login, settle } from "./helpers";

// What an operator does during a shift: read the analytics journal, look through the recognition history,
// search by appearance, and ask the assistant. Runs on whatever the server has recorded.

let w: Watcher;
async function as(page: Page, role: Role) {
  const c = creds(role);
  test.skip(!c, `no ${role} login given`);
  w = new Watcher(page);
  await login(page, c!.user, c!.password);
  w.take();
}
const problems = () => w.take().map((p) => `${p.kind}: ${p.detail}`);
const main = (page: Page) => page.locator("main").first();

/** The number on «Все» in the type switch: how many events match the other filters. */
async function eventCount(page: Page): Promise<number> {
  const all = main(page).getByRole("group", { name: "Тип аналитики" }).getByRole("button").first();
  return Number((await all.innerText()).replace(/\D/g, ""));
}
// a tile shows its picture, the title, the camera with the time, and a status
const tiles = (page: Page) => main(page).locator("button[aria-pressed]").filter({ hasText: /\d\d:\d\d/ });

test.describe("events", () => {
  test.beforeEach(async ({ page }) => {
    await as(page, "operator");
    await page.goto("/events");
    await settle(page, 2500);
  });

  test("shows the events of the last 7 days with a total", async ({ page }) => {
    const total = await eventCount(page);
    test.info().annotations.push({ type: "events", description: String(total) });
    if (total === 0) await expect(main(page)).toContainText("По этим фильтрам ничего нет");
    else expect(await tiles(page).count()).toBeGreaterThan(0);
    expect(problems()).toEqual([]);
  });

  test("«Нарушения» leaves only violations", async ({ page }) => {
    await main(page).getByRole("button", { name: /^Нарушения/ }).click();
    await settle(page, 2000);
    const n = await tiles(page).count();
    for (let i = 0; i < Math.min(n, 20); i++)
      await expect(tiles(page).nth(i)).toContainText(/Нарушение|Подтверждено|Отклонено/);
    expect(problems()).toEqual([]);
  });

  test("searching for something that does not exist shows the empty state", async ({ page }) => {
    await main(page).getByLabel("Поиск событий").fill(`нет-такого-${RUN}`);
    await settle(page, 2500);
    await expect(main(page)).toContainText("По этим фильтрам ничего нет");
    expect(problems()).toEqual([]);
  });

  test("an event opens beside the gallery and closes again", async ({ page }) => {
    test.skip((await tiles(page).count()) === 0, "no events");
    await tiles(page).first().click();
    const panel = page.getByRole("complementary", { name: "Событие" });
    await expect(panel).toBeVisible();
    // the crop is shown, or a «кадр удалён» placeholder once the image has expired
    await expect(panel.locator("img, [title*='удален'], [title*='удалён']").first()).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(panel).toBeHidden();
    expect(problems()).toEqual([]);
  });

  test("«По людям и машинам» shows each once and opens its appearances", async ({ page }) => {
    await main(page).getByRole("button", { name: "По людям и машинам" }).click();
    await settle(page, 2500);
    await main(page).getByLabel("Сортировка").selectOption("count");
    await settle(page, 2000);
    const card = main(page).locator("button").filter({ hasText: "Появлений" }).first();
    test.skip((await card.count()) === 0, "no people or plates recorded");
    const seen = Number(((await card.innerText()).match(/Появлений\s*(\d+)/) ?? [])[1]);
    await card.click();
    await settle(page, 2500);
    await expect(main(page)).toContainText("Все появления:");
    // events keep arriving while the test runs
    expect(await eventCount(page)).toBeGreaterThanOrEqual(seen);
    expect(problems()).toEqual([]);
  });

  test("a description finds people or says nobody fits", async ({ page }) => {
    await main(page).getByLabel("Поиск событий").fill("человек в зелёной куртке");
    await expect(main(page).getByText("Ищем людей, похожих на описание.")).toBeVisible();
    await page.waitForTimeout(1500);
    await expect(main(page).getByText(/Ищем похожих…/)).toBeHidden({ timeout: 60_000 });
    const found = (await tiles(page).count()) > 0;
    expect(found || /ничего нет/.test(await main(page).innerText())).toBe(true);
    expect(problems()).toEqual([]);
  });
});

test.describe("the old event pages", () => {
  test("lead to Events and nothing calls their addresses", async ({ page }) => {
    const old: string[] = [];
    page.on("request", (r) => {
      if (/\/api\/(monitoring|events)\//.test(r.url())) old.push(r.url());
    });
    await as(page, "operator");
    for (const path of ["/monitoring", "/monitoring/journal", "/monitoring/history", "/monitoring/search"]) {
      await page.goto(path);
      await expect(page).toHaveURL(/\/events$/);
    }
    // an event that is long gone says so instead of failing
    await page.goto("/monitoring/no-such-event");
    await expect(main(page)).toContainText("Этого события уже нет");
    expect(old).toEqual([]);
  });
});

test.describe("assistant", () => {
  test.setTimeout(240_000);

  test("operator asks about today's PPE violations and gets an answer", async ({ page }) => {
    await as(page, "operator");
    page.on("dialog", (d) => d.accept());
    await page.goto("/chat");
    await settle(page, 1500);
    await main(page).getByRole("button", { name: /Новый чат/ }).click();
    const box = main(page).getByRole("textbox");
    await box.fill(`Были ли сегодня нарушения СИЗ? (тест ${RUN})`);
    const answer = page.waitForResponse(
      (r) => r.request().method() === "POST" && /\/api\/chat\/conversations\/[^/]+\/messages$/.test(r.url()),
      { timeout: 30_000 },
    );
    await box.press("Enter");

    // the answer is streamed (server-sent events) and ends with a «done» event
    const res = await answer;
    expect(res.status()).toBe(200);
    const stream = await res.text();
    const events = stream.split("\n").filter((l) => l.startsWith("data: ")).map((l) => JSON.parse(l.slice(6)));
    const kinds = events.map((e) => e.type);
    expect(kinds.at(-1), `stream ended with ${kinds.at(-1)}: ${JSON.stringify(events.at(-1)).slice(0, 300)}`).toBe("done");
    const reply = events.filter((e) => e.type === "delta").map((e) => e.text).join("");
    test.info().annotations.push({ type: "tools", description: events.filter((e) => e.type === "tool_start").map((e) => e.tool).join(", ") });
    test.info().annotations.push({ type: "reply", description: reply.slice(0, 500) });
    expect(reply.trim().length, "empty reply").toBeGreaterThan(0);
    await expect(main(page).getByText(reply.trim().slice(0, 30), { exact: false }).first()).toBeVisible();
    const text = await main(page).innerText();
    expect(text).not.toMatch(/Ошибка модели|Модель недоступна|Ответ не получен/);
    expect(problems()).toEqual([]);

    // the chat is listed and can be removed
    // its rename / delete buttons appear on hover
    const item = main(page).locator(`button[title*="тест ${RUN}"]`).first();
    await item.hover();
    await item.locator("xpath=..").getByRole("button", { name: "Удалить" }).click();
    await expect(main(page).getByText(new RegExp(`тест ${RUN}`))).toHaveCount(0);
    expect(problems()).toEqual([]);
  });
});
