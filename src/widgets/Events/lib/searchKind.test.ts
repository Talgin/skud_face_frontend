import { describe, expect, it } from "vitest";
import { searchKind } from "./searchKind";

describe("what was typed into the search box", () => {
  it.each([
    "мужчина в белой рубашке с рюкзаком",
    "в чёрной куртке",
    "красном",
    "с бородой",
    "женщин",
    "man in a white shirt",
    "blue jeans, black backpack",
    "қара күртеше киген ер адам",
    "тот кто вчера вечером заходил",
  ])("a description: %s", (text) => expect(searchKind(text)).toBe("look"));

  it.each([
    "Иванов",
    "Бородин",
    "Бородина Анна",
    "Белов Сергей",
    "Чернова",
    "Краснов",
    "Шапкин",
    "Сериков Ерлан",
    "Қарабаев",
    "654KTA02",
    "418 KTA 02",
    "",
  ])("a name or a plate: %s", (text) => expect(searchKind(text)).toBe("name"));
});
