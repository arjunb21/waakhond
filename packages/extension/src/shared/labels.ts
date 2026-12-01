import type { PiiType } from "@waakhond/detector";

/**
 * Dutch names for each type: `label` (plural, the popup's switches), `short`
 * (singular, a row in the review panel) and a synthetic `example`.
 */
export const TYPE_LABELS: Readonly<Record<PiiType, { label: string; short: string; example: string }>> = {
  PERSOON: { label: "Namen", short: "Naam", example: "Sanne de Vries" },
  BSN: { label: "BSN", short: "BSN", example: "111 222 333" },
  IBAN: { label: "IBAN", short: "IBAN", example: "NL91 ABNA 0417 1643 00" },
  EMAIL: { label: "E-mailadressen", short: "E-mail", example: "sanne@example.nl" },
  TELEFOON: { label: "Telefoonnummers", short: "Telefoon", example: "06 12345678" },
  POSTCODE: { label: "Postcodes", short: "Postcode", example: "1234 AB" },
  ADRES: { label: "Straat + huisnummer", short: "Adres", example: "Kerkstraat 12" },
  GEBOORTEDATUM: { label: "Geboortedatums", short: "Geboortedatum", example: "geboren op 12-03-1987" },
};
