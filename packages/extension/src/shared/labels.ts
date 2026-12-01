import type { PiiType } from "@waakhond/detector";

/** Dutch names and a synthetic example for each type, shown in the popup and preview. */
export const TYPE_LABELS: Readonly<Record<PiiType, { label: string; example: string }>> = {
  PERSOON: { label: "Namen", example: "Sanne de Vries" },
  BSN: { label: "BSN", example: "111 222 333" },
  IBAN: { label: "IBAN", example: "NL91 ABNA 0417 1643 00" },
  EMAIL: { label: "E-mailadressen", example: "sanne@example.nl" },
  TELEFOON: { label: "Telefoonnummers", example: "06 12345678" },
  POSTCODE: { label: "Postcodes", example: "1234 AB" },
  ADRES: { label: "Straat + huisnummer", example: "Kerkstraat 12" },
  GEBOORTEDATUM: { label: "Geboortedatums", example: "geboren op 12-03-1987" },
};
