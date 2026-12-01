/**
 * Generates the synthetic dev set: testset/dev.jsonl.
 *
 *   node testset/generate.ts            # writes 400 texts, seed 20261201
 *   node testset/generate.ts --n 50 --seed 7 --out /tmp/x.jsonl
 *
 * Every value is synthetic. Names are random combinations from the lists below
 * (kept separate from the detector's own lists on purpose: about a third of
 * these names are not in the detector's lists, so the eval also measures the
 * context clues). BSNs and IBANs are random numbers with valid checksums,
 * computed here independently of the detector code. Emails use example.* domains.
 *
 * Texts are built piece by piece, so every label's character offsets are exact.
 */
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

// ---------- deterministic randomness ----------

/** mulberry32: small, fast, seedable PRNG. Same seed -> same test set. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

class Rng {
  readonly #next: () => number;
  constructor(seed: number) {
    this.#next = mulberry32(seed);
  }
  float(): number {
    return this.#next();
  }
  int(min: number, max: number): number {
    return min + Math.floor(this.#next() * (max - min + 1));
  }
  pick<T>(items: readonly T[]): T {
    const item = items[Math.floor(this.#next() * items.length)];
    if (item === undefined) throw new Error("pick from empty list");
    return item;
  }
  chance(p: number): boolean {
    return this.#next() < p;
  }
  digits(n: number): string {
    let s = "";
    for (let i = 0; i < n; i++) s += String(this.int(0, 9));
    return s;
  }
}

// ---------- labelled text builder ----------

export interface Entity {
  type: string;
  start: number;
  end: number;
  text: string;
}

export interface Example {
  id: string;
  split: "dev" | "heldout";
  kind: string;
  text: string;
  entities: Entity[];
}

class Doc {
  text = "";
  entities: Entity[] = [];
  /** Plain text. */
  t(s: string): this {
    this.text += s;
    return this;
  }
  /** Labelled entity. */
  e(type: string, s: string): this {
    this.entities.push({ type, start: this.text.length, end: this.text.length + s.length, text: s });
    this.text += s;
    return this;
  }
}

// ---------- vocabulary (synthetic, independent of the detector's lists) ----------

const FIRST = [
  "Sanne", "Daan", "Lotte", "Pieter", "Femke", "Joost", "Anouk", "Thijs", "Eva", "Bram", "Noa", "Lucas", "Fenna", "Jesse",
  "Ilse", "Ruben", "Marloes", "Koen", "Iris", "Wouter", "Mohamed", "Fatima", "Yusuf", "Elif", "Mehmet", "Zeynep",
  "Hamza", "Khadija", "Priya", "Rajesh", "Dewi", "Kofi", "Agnieszka", "Piotr", "Lucía", "Mila", "Sem", "Julia",
  "Tess", "Gijs", "Floor", "Hidde", "Jasmijn", "Teun", "Roos", "Fleur", "Ayoub", "Imane", "Nordin", "Esra",
  // not in the detector's lists:
  "Wietske", "Sietse", "Jildou", "Tjeerd", "Merel", "Lieke", "Douwe", "Germaine", "Rinske", "Brecht", "Yfke",
  "Oussama", "Nawal", "Selin", "Baran", "Anissa", "Joëlle", "Mirte", "Ids", "Wiebe", "Marit", "Benthe", "Quirine",
];

const SURNAME = [
  "Jansen", "de Vries", "van den Berg", "Bakker", "Visser", "Smit", "de Boer", "Mulder", "de Groot", "Bos",
  "Hendriks", "Dekker", "van Dijk", "Brouwer", "de Wit", "Dijkstra", "van der Meer", "van Leeuwen", "Kok",
  "de Haan", "Vermeulen", "Hoekstra", "Kaya", "Yılmaz", "Demir", "Çelik", "El Amrani", "Benali", "Ramdin",
  "Kowalski", "Nguyen", "Mensah", "van der Linden", "Peters", "de Jong", "Willems", "Koster", "Postma",
  // not in the detector's lists:
  "Wesselink", "Hilbrands", "Tjeerdsma", "Oudshoorn", "Kloosterboer", "van Zuylen", "ter Beek", "Brinkhuis",
  "Haverkamp", "Rozendaal", "van Ommeren", "Heemskerk", "Ouwehand", "El Hamdaoui", "Aydemir", "Kuijer",
  "Sluijter", "Doornbos", "van Wageningen", "Leijten", "Scholtens",
];

const AMBIGUOUS_SURNAME = ["Bakker", "Visser", "Smit", "de Boer", "Mulder", "Kok", "Bos", "Koster", "Dekker", "Brouwer"];

const CITIES = [
  "Amsterdam", "Rotterdam", "Utrecht", "Den Haag", "Eindhoven", "Groningen", "Zwolle", "Leiden", "Haarlem",
  "Nijmegen", "Arnhem", "Breda", "Tilburg", "Delft", "Gouda", "Amersfoort", "Leeuwarden", "Almere", "Deventer",
];

const STREET_PREFIX = [
  "Kerk", "Dorps", "School", "Molen", "Stations", "Wilhelmina", "Juliana", "Beatrix", "Oranje", "Rembrandt",
  "Vondel", "Linden", "Eiken", "Beuken", "Berken", "Tulpen", "Rozen", "Hoofd", "Spoor", "Zuider", "Noorder",
  "Merel", "Lijster", "Heren", "Keizers", "Brouwers", "Bloemen", "Zonnebloem", "Esdoorn", "Populieren",
];
const STREET_SUFFIX = ["straat", "laan", "weg", "plein", "gracht", "kade", "singel", "dijk", "hof", "park"];
const MULTIWORD_STREETS = [
  "Laan van Meerdervoort", "Laan van Nieuw Oost-Indië", "Burgemeester de Withstraat", "Prins Bernhardlaan",
  "Jan Pieterszoon Coenstraat", "Graaf Florislaan", "Van Heenvlietlaan", "Koningin Emmalaan", "Nieuwe Binnenweg",
  "Oude Gracht", "Rokin", "Damrak", "Spui", "Lange Voorhout",
];

const COMPANIES = [
  "Groenteboer Verhoef", "Installatiebedrijf De Ster", "Tandartspraktijk Noord", "Fietsenmaker Snel", "Kapsalon Knip",
  "Bouwbedrijf Hoogland", "Drukkerij Inkt & Co", "Thuiszorg De Linde", "Webshop Kastanje", "Juwelier Goud",
];

const MONTHS = ["januari", "februari", "maart", "april", "mei", "juni", "juli", "augustus", "september", "oktober", "november", "december"];

// ---------- value generators ----------

function elfproefOk(d: string): boolean {
  let sum = 0;
  for (let i = 0; i < 8; i++) sum += Number(d[i]) * (9 - i);
  sum -= Number(d[8]);
  return sum % 11 === 0 && d !== "000000000";
}

function validBsnDigits(r: Rng): string {
  for (;;) {
    const d = String(r.int(1, 9)) + r.digits(8);
    if (elfproefOk(d)) return d;
  }
}

function invalidNineDigits(r: Rng): string {
  for (;;) {
    const d = String(r.int(1, 9)) + r.digits(8);
    if (!elfproefOk(d)) return d;
  }
}

function formatBsn(r: Rng, d: string): string {
  const f = r.int(0, 9);
  if (f < 6) return d;
  if (f < 8) return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6)}`;
  if (f < 9) return `${d.slice(0, 4)}.${d.slice(4, 6)}.${d.slice(6)}`;
  return `${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6)}`;
}

function mod97(numeric: string): number {
  let rem = 0;
  for (const ch of numeric) rem = (rem * 10 + Number(ch)) % 97;
  return rem;
}

function iban(r: Rng, country = "NL"): string {
  const bank = r.pick(["ABNA", "INGB", "RABO", "SNSB", "TRIO", "BUNQ", "ASNB", "KNAB"]);
  const bban = country === "NL" ? bank + r.digits(10) : r.digits(18); // DE: 8-digit bank code + 10 digits
  const letters = (s: string) => [...s].map((c) => (c >= "A" && c <= "Z" ? String(c.charCodeAt(0) - 55) : c)).join("");
  const check = 98 - mod97(letters(bban + country + "00"));
  const compact = country + String(check).padStart(2, "0") + bban;
  return r.chance(0.55) ? compact.replace(/(.{4})(?=.)/g, "$1 ") : compact;
}

function brokenIban(r: Rng): string {
  const good = iban(r).replace(/ /g, "");
  const last = Number(good.at(-1));
  return good.slice(0, -1) + String((last + 1) % 10);
}

function phone(r: Rng): string {
  const mobile = r.chance(0.6);
  if (mobile) {
    const rest = r.digits(8);
    const f = r.int(0, 7);
    switch (f) {
      case 0: return `06${rest}`;
      case 1: return `06-${rest}`;
      case 2: return `06 ${rest}`;
      case 3: return `06 ${rest.slice(0, 2)} ${rest.slice(2, 4)} ${rest.slice(4, 6)} ${rest.slice(6)}`;
      case 4: return `+31 6 ${rest}`;
      case 5: return `+316${rest}`;
      case 6: return `0031 6 ${rest.slice(0, 4)} ${rest.slice(4)}`;
      default: return `+31 (0)6 ${rest}`;
    }
  }
  const area = r.pick(["010", "020", "030", "040", "050", "070", "0172", "0118", "0592", "024", "053", "0485"]);
  const rest = r.digits(10 - area.length);
  const f = r.int(0, 3);
  if (f === 0) return `${area}-${rest}`;
  if (f === 1) return `${area} ${rest}`;
  if (f === 2 && area.length === 3) return `${area} ${rest.slice(0, 3)} ${rest.slice(3)}`;
  return `+31 ${area.slice(1)} ${rest}`;
}

function postcode(r: Rng): string {
  const letters = "ABCDEFGHJKLMNPRSTVWXZ";
  let pair: string;
  do pair = r.pick([...letters]) + r.pick([...letters]);
  while (["SA", "SD", "SS", "KM", "GB", "MB", "KG", "MM", "CM"].includes(pair));
  return `${r.int(1000, 9999)}${r.chance(0.8) ? " " : ""}${pair}`;
}

function street(r: Rng): string {
  if (r.chance(0.22)) return r.pick(MULTIWORD_STREETS);
  return r.pick(STREET_PREFIX) + r.pick(STREET_SUFFIX);
}

function houseNumber(r: Rng): string {
  const n = r.int(1, 240);
  const f = r.int(0, 9);
  if (f < 6) return String(n);
  if (f === 6) return `${n}${r.pick(["a", "b", "c"])}`;
  if (f === 7) return `${n}-${r.pick(["A", "B", "1", "2", "3"])}`;
  if (f === 8) return `${n} hs`;
  return `${n} bis`;
}

function address(r: Rng): string {
  return `${street(r)} ${houseNumber(r)}`;
}

function birthDate(r: Rng): string {
  const y = r.int(1940, 2008);
  const m = r.int(1, 12);
  const d = r.int(1, 28);
  const pad = (x: number) => String(x).padStart(2, "0");
  const f = r.int(0, 4);
  if (f === 0) return `${pad(d)}-${pad(m)}-${y}`;
  if (f === 1) return `${pad(d)}/${pad(m)}/${y}`;
  if (f === 2) return `${d} ${MONTHS[m - 1]} ${y}`;
  if (f === 3) return `${y}-${pad(m)}-${pad(d)}`;
  return `${pad(d)}.${pad(m)}.${y}`;
}

function otherDate(r: Rng): string {
  const pad = (x: number) => String(x).padStart(2, "0");
  return r.chance(0.5) ? `${pad(r.int(1, 28))}-${pad(r.int(1, 12))}-202${r.int(4, 7)}` : `${r.int(1, 28)} ${r.pick(MONTHS)} 202${r.int(4, 7)}`;
}

function capitalise(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

interface Person {
  first: string;
  last: string;
  full: string;
  initials: string;
}

function person(r: Rng, ambiguous = false): Person {
  const first = r.pick(FIRST);
  const last = ambiguous ? r.pick(AMBIGUOUS_SURNAME) : r.pick(SURNAME);
  const second = r.chance(0.15) ? r.pick(FIRST.filter((f) => f !== first)) : "";
  const initials = second ? `${first[0]}.${second[0]}.` : `${first[0]}.`;
  return { first, last, full: second && r.chance(0.3) ? `${first} ${second} ${last}` : `${first} ${last}`, initials };
}

/** Surname as it appears after "meneer"/"mevrouw": tussenvoegsel in lower case. */
const lastAfterTitle = (p: Person) => p.last;

function emailFor(r: Rng, p: Person): string {
  const clean = (s: string) =>
    s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ı/g, "i").replace(/[^a-z]/g, "");
  const domain = r.pick(["example.com", "example.nl", "example.org", "mail.example.nl", "post.example.com"]);
  const f = r.int(0, 3);
  if (f === 0) return `${clean(p.first)}.${clean(p.last)}@${domain}`;
  if (f === 1) return `${clean(p.first)[0]}.${clean(p.last)}@${domain}`;
  if (f === 2) return `${clean(p.first)}${r.int(1, 99)}@${domain}`;
  return `${clean(p.first)}+${r.pick(["werk", "zorg", "shop"])}@${domain}`;
}

function price(r: Rng): string {
  return `€ ${r.int(1, 2999).toLocaleString("nl-NL")},${String(r.int(0, 99)).padStart(2, "0")}`;
}

// ---------- templates ----------

type Template = (r: Rng, d: Doc) => void;

const greeting = (r: Rng, d: Doc, p: Person) => {
  const g = r.pick(["Beste", "Hoi", "Hallo", "Lieve", "Dag", "Goedemorgen"]);
  d.t(`${g} `).e("PERSOON", p.first).t(",\n\n");
};

const formalGreeting = (r: Rng, d: Doc, p: Person) => {
  const g = r.pick(["Geachte heer", "Geachte mevrouw", "Beste meneer", "Beste mevrouw"]);
  d.t(`${g} `).e("PERSOON", lastAfterTitle(p)).t(",\n\n");
};

const closing = (r: Rng, d: Doc, p: Person) => {
  const c = r.pick(["Met vriendelijke groet,", "Groet,", "Groetjes,", "Hartelijke groet,", "Mvg,"]);
  d.t(`\n\n${c}\n`).e("PERSOON", r.chance(0.6) ? p.full : p.first);
};

const TEMPLATES: Record<string, Template[]> = {
  email: [
    (r, d) => {
      const p = person(r);
      const me = person(r);
      greeting(r, d, p);
      d.t("Zoals besproken stuur ik je hierbij mijn gegevens voor de aanmelding. Mijn telefoonnummer is ")
        .e("TELEFOON", phone(r))
        .t(" en je kunt me ook mailen op ")
        .e("EMAIL", emailFor(r, me))
        .t(".");
      closing(r, d, me);
    },
    (r, d) => {
      const p = person(r);
      formalGreeting(r, d, p);
      d.t(`Wij hebben uw betaling van ${price(r)} voor factuur ${r.int(2024, 2026)}-${r.digits(4)} in goede orde ontvangen. `)
        .t("Het bedrag wordt teruggestort op rekening ")
        .e("IBAN", iban(r))
        .t(` binnen ${r.int(3, 10)} werkdagen.`);
      d.t(`\n\nMet vriendelijke groet,\nKlantenservice ${r.pick(COMPANIES)}`);
    },
    (r, d) => {
      const p = person(r);
      const me = person(r);
      greeting(r, d, p);
      d.t("Per 1 ").t(r.pick(MONTHS)).t(" verhuis ik naar ")
        .e("ADRES", address(r))
        .t(", ")
        .e("POSTCODE", postcode(r))
        .t(` ${r.pick(CITIES)}. Wil je dit aanpassen in de administratie?`);
      closing(r, d, me);
    },
    (r, d) => {
      const p = person(r);
      d.t("T.a.v. ").e("PERSOON", `${p.initials} ${p.last}`).t("\n\n");
      d.t(`Hierbij bevestigen wij uw afspraak op ${otherDate(r)} om ${r.int(8, 16)}:${r.pick(["00", "15", "30", "45"])} uur. `)
        .t("Neemt u uw identiteitsbewijs mee? Bij verhindering graag bellen naar ")
        .e("TELEFOON", phone(r))
        .t(".");
    },
    (r, d) => {
      const p = person(r);
      const colleague = person(r);
      greeting(r, d, p);
      d.t("Kun je het contract van ").e("PERSOON", colleague.full).t(" nog even nakijken? ")
        .t(`Het staat in de map Juridisch onder dossiernummer ${r.digits(7)}. Ik heb ook `)
        .e("PERSOON", colleague.first)
        .t(" zelf in de cc gezet.");
      closing(r, d, person(r));
    },
    (r, d) => {
      const p = person(r);
      d.t("Goedemiddag,\n\nIk ben op zoek naar een bakker die glutenvrij brood levert voor ons evenement van ")
        .t(otherDate(r))
        .t(". Kunt u mij een offerte sturen? U bereikt mij via ")
        .e("EMAIL", emailFor(r, p))
        .t(".");
      closing(r, d, p);
    },
  ],
  client_note: [
    (r, d) => {
      const p = person(r);
      d.t(`Intakegesprek ${otherDate(r)}\nCliënt: `).e("PERSOON", p.full).t(", geboren op ")
        .e("GEBOORTEDATUM", birthDate(r))
        .t(". BSN ")
        .e("BSN", formatBsn(r, validBsnDigits(r)))
        .t(". Woont sinds kort alleen en vraagt ondersteuning bij de administratie. Volgende afspraak over twee weken.");
    },
    (r, d) => {
      const p = person(r, true);
      d.t("Telefonisch contact met mevrouw ").e("PERSOON", lastAfterTitle(p))
        .t(". Zij geeft aan dat de huur al twee maanden niet is betaald. Afgesproken dat ")
        .e("PERSOON", p.first)
        .t(" de bankafschriften meeneemt naar het volgende gesprek.");
    },
    (r, d) => {
      const p = person(r);
      d.t("Zaak ").t(r.digits(6)).t(" - ").e("PERSOON", p.full)
        .t("\nGeboortedatum: ")
        .e("GEBOORTEDATUM", birthDate(r))
        .t("\nAdres: ")
        .e("ADRES", address(r))
        .t(", ")
        .e("POSTCODE", postcode(r))
        .t(` ${r.pick(CITIES)}\nCliënt heeft bezwaar gemaakt tegen de beschikking van ${otherDate(r)}.`);
    },
    (r, d) => {
      const p = person(r, true);
      d.t("Meneer ").e("PERSOON", lastAfterTitle(p))
        .t(" belde over zijn uitkering. ")
        .e("PERSOON", lastAfterTitle(p).replace(/^(de|van|ter)\s/, (m) => capitalise(m)))
        .t(" wil graag een afspraak met de consulent. Terugbellen op ")
        .e("TELEFOON", phone(r))
        .t(".");
    },
    (r, d) => {
      const p = person(r);
      const doctor = person(r);
      d.t("Patiënt ").e("PERSOON", p.full).t(" (geb. ").e("GEBOORTEDATUM", birthDate(r))
        .t(") meldt zich met rugklachten. Verwezen door huisarts ")
        .e("PERSOON", `${doctor.initials} ${doctor.last}`)
        .t(". Medicatie ongewijzigd. Controle over 6 weken.");
    },
    (r, d) => {
      const p = person(r);
      d.t("HR-notitie: ").e("PERSOON", p.full)
        .t(` is per 1 ${r.pick(MONTHS)} in dienst als ${r.pick(["administratief medewerker", "verpleegkundige", "monteur", "docent"])}. `)
        .t("Salaris wordt overgemaakt op ")
        .e("IBAN", iban(r))
        .t(". Personeelsnummer ")
        .t(invalidNineDigits(r))
        .t(".");
    },
  ],
  chat: [
    (r, d) => {
      const p = person(r);
      d.t(r.pick(["hoi ", "hey ", "hee "])).e("PERSOON", p.first.toLowerCase()).t(r.pick([", ", " "]))
        .t("kun je me even bellen? mijn nummer is ")
        .e("TELEFOON", phone(r));
    },
    (r, d) => {
      const p = person(r);
      d.t("Wie heeft het nummer van ").e("PERSOON", p.first).t("? Is het ").e("TELEFOON", phone(r)).t(" of is dat oud?");
    },
    (r, d) => {
      d.t(`ik ga zo even langs de bakker, iemand nog iets nodig? ${r.pick(["😊", "", "!"])}`);
    },
    (r, d) => {
      const p = person(r);
      d.t("Kun jij dit aan ").e("PERSOON", p.first).t(" doorsturen? Mail is ").e("EMAIL", emailFor(r, p));
    },
    (r, d) => {
      const p = person(r, true);
      d.e("PERSOON", p.full).t(" komt morgen de sleutels brengen. ")
        .e("PERSOON", p.last.replace(/^de\s/, "De "))
        .t(` zei rond ${r.int(9, 17)} uur.`);
    },
    (r, d) => {
      d.t(`De visser bij de haven had vandaag verse haring, ${price(r)} per stuk. Zullen we de boer op met het nieuwe product?`);
    },
    (r, d) => {
      const p = person(r);
      d.t("@").e("PERSOON", p.first.toLowerCase()).t(" kun jij de presentatie van ").t(otherDate(r)).t(" delen?");
    },
    (r, d) => {
      d.t(`Mijn nieuwe laptop heeft ${r.pick(["1000 GB", "2000 GB", "512 GB"])} opslag en ik reed vandaag ${r.int(1100, 1900)} km. Bestelnummer ${invalidNineDigits(r)}.`);
    },
    (r, d) => {
      const p = person(r);
      d.t("Gisteren nog met ").e("PERSOON", p.full).t(" gesproken, ze woont nu op de ")
        .e("ADRES", address(r))
        .t(r.pick([" in ", " te "]))
        .t(r.pick(CITIES));
    },
  ],
  invoice: [
    (r, d) => {
      const p = person(r);
      d.t(`FACTUUR ${r.int(2024, 2026)}-${r.digits(4)}\nFactuurdatum: ${otherDate(r)}\n\nAan: `).e("PERSOON", p.full)
        .t("\n").e("ADRES", address(r)).t("\n").e("POSTCODE", postcode(r)).t(` ${r.pick(CITIES)}\n\n`)
        .t(`Werkzaamheden: ${price(r)}\nBTW 21%: ${price(r)}\n\nGraag binnen 14 dagen overmaken op `)
        .e("IBAN", iban(r))
        .t(` o.v.v. het factuurnummer.\nKvK ${r.digits(8)} | BTW NL${r.digits(9)}B01`);
    },
    (r, d) => {
      d.t(`Orderbevestiging\nOrdernummer: ${invalidNineDigits(r)}\nKlantnummer: ${r.digits(7)}\n`)
        .t(`Artikel: ${r.pick(["Bureaustoel", "Koffiemachine", "Fietstas", "Tuinset"])} - ${price(r)}\nVerzendkosten: ${price(r)}\n`)
        .t(`Verwachte levering: ${otherDate(r)}`);
    },
    (r, d) => {
      const p = person(r);
      d.t("Afleveradres:\n").e("PERSOON", p.full).t("\n").e("ADRES", address(r)).t("\n").e("POSTCODE", postcode(r))
        .t(` ${r.pick(CITIES)}\nTel: `).e("TELEFOON", phone(r)).t("\nE-mail: ").e("EMAIL", emailFor(r, p));
    },
    (r, d) => {
      const p = person(r);
      d.t(`Creditnota bij order ${r.digits(10)}\nRetour van ${price(r)} wordt gestort op `)
        .e("IBAN", iban(r))
        .t(" t.n.v. ")
        .e("PERSOON", `${p.initials} ${p.last}`)
        .t(".");
    },
  ],
  form: [
    (r, d) => {
      const p = person(r);
      d.t("Naam: ").e("PERSOON", p.full).t("\nGeboortedatum: ").e("GEBOORTEDATUM", birthDate(r))
        .t("\nBSN: ").e("BSN", formatBsn(r, validBsnDigits(r)))
        .t("\nTelefoon: ").e("TELEFOON", phone(r))
        .t("\nE-mail: ").e("EMAIL", emailFor(r, p));
    },
    (r, d) => {
      const p = person(r);
      d.t("Aanvrager: ").e("PERSOON", p.full).t("\nAdres: ").e("ADRES", address(r)).t(", ").e("POSTCODE", postcode(r))
        .t(` ${r.pick(CITIES)}\nRekeningnummer: `).e("IBAN", iban(r))
        .t(`\nDatum aanvraag: ${otherDate(r)}`);
    },
    (r, d) => {
      const p = person(r);
      d.t("Gegevens partner: ").e("PERSOON", p.full).t(", geboren ").e("GEBOORTEDATUM", birthDate(r))
        .t(" te ")
        .t(r.pick(CITIES))
        .t(", burgerservicenummer ")
        .e("BSN", formatBsn(r, validBsnDigits(r)))
        .t(".");
    },
  ],
  negative: [
    (r, d) => {
      d.t(`De vergadering van ${otherDate(r)} is verplaatst. We beginnen om ${r.int(9, 15)}:00 uur in zaal ${r.int(1, 9)}. Agenda volgt.`);
    },
    (r, d) => {
      d.t(`Referentie ${invalidNineDigits(r)} is verwerkt. Het totaalbedrag van ${price(r)} wordt binnen 5 dagen afgeschreven.`);
    },
    (r, d) => {
      d.t(`Bij de bakker op de hoek kost een volkorenbrood nu ${price(r)}. De smid ernaast is gesloten tot ${otherDate(r)}.`);
    },
    (r, d) => {
      d.t(`Kun je een samenvatting maken van hoofdstuk ${r.int(2, 14)}? Het gaat over de arbeidsmarkt in ${r.pick(CITIES)} sinds ${r.int(1990, 2020)}.`);
    },
    (r, d) => {
      d.t(`Ticketnummer ${invalidNineDigits(r)}: de printer op verdieping ${r.int(1, 6)} is kapot. Er staat ${r.int(1200, 9800)} km file op de snelweg.`);
    },
    (r, d) => {
      d.t(`Ongeldige rekening ${brokenIban(r)} geweigerd door de bank. Probeer het opnieuw met een ander nummer.`);
    },
    (r, d) => {
      d.t(`${r.pick(COMPANIES)} is gevestigd in ${r.pick(CITIES)}. KvK ${r.digits(8)}, BTW NL${r.digits(9)}B0${r.int(1, 9)}.`);
    },
    (r, d) => {
      d.t(`Wat is het verschil tussen een roos en een tulp? En waarom heet ${r.pick(CITIES)} eigenlijk zo?`);
    },
  ],
};

/** How often each kind appears. Negatives are ~15%. */
const KIND_WEIGHTS: [string, number][] = [
  ["email", 0.22],
  ["client_note", 0.18],
  ["chat", 0.22],
  ["invoice", 0.13],
  ["form", 0.1],
  ["negative", 0.15],
];

export function generate(n: number, seed: number): Example[] {
  const r = new Rng(seed);
  const out: Example[] = [];
  for (let i = 0; i < n; i++) {
    let x = r.float();
    let kind = "email";
    for (const [k, w] of KIND_WEIGHTS) {
      if (x < w) {
        kind = k;
        break;
      }
      x -= w;
    }
    const d = new Doc();
    r.pick(TEMPLATES[kind] ?? [])(r, d);
    out.push({ id: `gen-${String(i + 1).padStart(4, "0")}`, split: "dev", kind, text: d.text, entities: d.entities });
  }
  return out;
}

// ---------- CLI ----------

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { values } = parseArgs({
    options: {
      n: { type: "string", default: "400" },
      seed: { type: "string", default: "20261201" },
      out: { type: "string", default: fileURLToPath(new URL("./dev.jsonl", import.meta.url)) },
    },
  });
  const examples = generate(Number(values.n), Number(values.seed));
  writeFileSync(values.out, examples.map((e) => JSON.stringify(e)).join("\n") + "\n");
  const counts: Record<string, number> = {};
  for (const e of examples) for (const ent of e.entities) counts[ent.type] = (counts[ent.type] ?? 0) + 1;
  console.log(`Wrote ${examples.length} examples to ${values.out}`);
  console.log(counts);
}
