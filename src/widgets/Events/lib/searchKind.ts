export type SearchKind = "name" | "look";

const COLOR =
  /^(красн|бел|черн|син|зелен|желт|сер|голуб|оранжев|коричнев|бежев|розов|фиолетов|темн|светл|бордов)(ый|ий|ой|ая|яя|ое|ее|ом|ем|ую|юю|ых|их|ые|ие|ей|ым|им)$/;

// a word may continue with a case ending, but not with a surname's: «бородой» is a look, «Бородин» is not
const RU =
  /^(мужчин|женщин|парен|парн|девушк|девочк|мальчик|ребен|челове|рубашк|футболк|куртк|пальто|пиджак|костюм|плать|юбк|джинс|брюк|штан|шорт|свитер|кофт|толстовк|худи|рюкзак|сумк|шапк|кепк|каск|жилет|очк|бород|капюшон|шарф|волос|одежд)(.{0,3})$/;
const SURNAME_END = /^(ин|ина|ину|ов|ова|ову|ев|ева|еву)$/;

const KK =
  /^(киген|киімді|ер|әйел|адам|қыз|жігіт|қара|ақ|қызыл|көк|сары|жасыл|(күрте|күртеше|жейде|көйлек|сөмке|шалбар|рюкзак)\S{0,4})$/;

const EN =
  /^(man|men|woman|women|boy|girl|person|people|guy|lady|wearing|red|white|black|blue|green|yellow|gr[ae]y|orange|brown|beige|pink|purple|dark|light|navy|(jacket|shirt|t-shirt|tshirt|coat|suit|dress|skirt|sweater|hoodie|vest|backpack|bag|hat|cap|helmet|scarf|short)s?|jeans|trousers|pants|glasses|beard|hair)$/;

function isLookWord(word: string): boolean {
  const ru = RU.exec(word);
  if (ru) return !SURNAME_END.test(ru[2]);
  return COLOR.test(word) || KK.test(word) || EN.test(word);
}

/**
 * What the text in the search box is: a name or plate number (looked up in the events' titles), or a
 * description of someone's look (compared with the pictures). The page says which one it took and offers
 * the other, so a wrong guess costs one click.
 */
export function searchKind(text: string): SearchKind {
  const words = text
    .toLowerCase()
    .replace(/ё/g, "е")
    .split(/[\s,.;:«»"“”]+/)
    .filter(Boolean);
  if (words.some(isLookWord)) return "look";
  // nobody's name has five words
  return words.length >= 5 ? "look" : "name";
}
