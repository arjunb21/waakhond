import type { PiiType } from "@waakhond/detector";

/**
 * Every piece of text Waakhond shows, in English and Dutch.
 *
 * We do not use chrome.i18n for the UI: it always follows Chrome's own language
 * and cannot be switched by the user. chrome.i18n (_locales/) is only used for
 * the extension's name and description in the store and on chrome://extensions.
 */

export type Language = "en" | "nl";
export type LanguageSetting = "auto" | Language;

export interface TypeText {
  /** Plural, for the popup's switches. */
  label: string;
  /** Singular, for a row in the review panel. */
  short: string;
  /** A synthetic example. */
  example: string;
}

export interface Strings {
  panelTitle: string;
  countAll: (n: number) => string;
  countSome: (n: number, total: number) => string;
  fieldsCaption: string;
  previewHeading: string;
  back: string;
  sendOriginal: string;
  sendOriginalTitle: string;
  replaceAndSend: string;
  sendWithoutReplacing: string;
  closeNotice: string;
  noticeEdited: string;
  noticeUnverified: string;
  noticeUnreadable: string;
  noticeMultiple: string;
  restoredTitle: (placeholder: string) => string;
  types: Record<PiiType, TypeText>;
  popup: {
    language: string;
    masterTitle: string;
    masterLabel: string;
    stateOff: string;
    protection: string;
    previewName: string;
    previewHint: string;
    dataTypes: string;
    typeSwitch: (label: string) => string;
    thisTab: string;
    checking: string;
    unsupported: string;
    tabStatus: (site: string, remembered: number, replaced: number) => string;
    forget: string;
    footer: string;
  };
}

const en: Strings = {
  panelTitle: "Waakhond is checking your message",
  countAll: (n) => `${n} ${n === 1 ? "field" : "fields"} to replace`,
  countSome: (n, total) => `${n} of ${total} fields to replace`,
  fieldsCaption: "Personal data found and what replaces it",
  previewHeading: "This is what will be sent",
  back: "Back",
  sendOriginal: "Send original",
  sendOriginalTitle: "Send this one message without replacements",
  replaceAndSend: "Replace and send",
  sendWithoutReplacing: "Send without replacing",
  closeNotice: "Close notice",
  noticeEdited: "Your message changed while it was being checked. Press send again.",
  noticeUnverified:
    "Waakhond could not safely update your message and did not send it. Check your message and try again.",
  noticeUnreadable: "Waakhond could not read your whole message and did not send it.",
  noticeMultiple:
    "Waakhond found personal data in more than one text box and sent nothing. Send them one at a time.",
  restoredTitle: (placeholder) => `Waakhond: the AI saw ${placeholder}`,
  types: {
    PERSOON: { label: "Names", short: "Name", example: "Sanne de Vries" },
    BSN: { label: "BSN", short: "BSN", example: "111 222 333" },
    IBAN: { label: "IBAN", short: "IBAN", example: "NL91 ABNA 0417 1643 00" },
    EMAIL: { label: "Email addresses", short: "Email", example: "sanne@example.nl" },
    TELEFOON: { label: "Phone numbers", short: "Phone", example: "06 12345678" },
    POSTCODE: { label: "Postcodes", short: "Postcode", example: "1234 AB" },
    ADRES: { label: "Street + number", short: "Address", example: "Kerkstraat 12" },
    GEBOORTEDATUM: { label: "Dates of birth", short: "Date of birth", example: "12-03-1987" },
  },
  popup: {
    language: "Language",
    masterTitle: "Waakhond on or off",
    masterLabel: "Waakhond on",
    stateOff: "Waakhond is off. Messages go to the AI unchanged.",
    protection: "Protection",
    previewName: "Check before sending",
    previewHint: "Off: replace without asking.",
    dataTypes: "Types of data",
    typeSwitch: (label) => `Replace ${label.toLowerCase()}`,
    thisTab: "This tab",
    checking: "Checking…",
    unsupported: "Waakhond works on chatgpt.com and claude.ai. Open one of them in this tab.",
    tabStatus: (site, remembered, replaced) =>
      `${site}: ${remembered} ${remembered === 1 ? "value" : "values"} in memory, replaced ${replaced} ${replaced === 1 ? "time" : "times"}.`,
    forget: "Forget everything in this tab",
    footer: "100% local. Waakhond makes no network requests and only stores these settings.",
  },
};

const nl: Strings = {
  panelTitle: "Waakhond controleert je bericht",
  countAll: (n) => `${n} ${n === 1 ? "veld" : "velden"} vervangen`,
  countSome: (n, total) => `${n} van ${total} velden vervangen`,
  fieldsCaption: "Gevonden persoonsgegevens en hun vervanging",
  previewHeading: "Zo gaat je bericht weg",
  back: "Terug",
  sendOriginal: "Origineel versturen",
  sendOriginalTitle: "Verstuur dit ene bericht zonder vervanging",
  replaceAndSend: "Vervangen en versturen",
  sendWithoutReplacing: "Versturen zonder vervanging",
  closeNotice: "Melding sluiten",
  noticeEdited: "Je bericht is gewijzigd tijdens de controle. Druk opnieuw op verzenden.",
  noticeUnverified:
    "Waakhond kon je bericht niet veilig aanpassen en heeft het niet verstuurd. Controleer je bericht en probeer het opnieuw.",
  noticeUnreadable: "Waakhond kon je bericht niet volledig lezen en heeft het niet verstuurd.",
  noticeMultiple:
    "Waakhond ziet persoonsgegevens in meer dan één invoerveld en heeft niets verstuurd. Verstuur ze één voor één.",
  restoredTitle: (placeholder) => `Waakhond: de AI zag ${placeholder}`,
  types: {
    PERSOON: { label: "Namen", short: "Naam", example: "Sanne de Vries" },
    BSN: { label: "BSN", short: "BSN", example: "111 222 333" },
    IBAN: { label: "IBAN", short: "IBAN", example: "NL91 ABNA 0417 1643 00" },
    EMAIL: { label: "E-mailadressen", short: "E-mail", example: "sanne@example.nl" },
    TELEFOON: { label: "Telefoonnummers", short: "Telefoon", example: "06 12345678" },
    POSTCODE: { label: "Postcodes", short: "Postcode", example: "1234 AB" },
    ADRES: { label: "Straat + huisnummer", short: "Adres", example: "Kerkstraat 12" },
    GEBOORTEDATUM: { label: "Geboortedatums", short: "Geboortedatum", example: "12-03-1987" },
  },
  popup: {
    language: "Taal",
    masterTitle: "Waakhond aan of uit",
    masterLabel: "Waakhond aan",
    stateOff: "Waakhond staat uit. Berichten gaan ongewijzigd naar de AI.",
    protection: "Bescherming",
    previewName: "Toon controle vóór verzenden",
    previewHint: "Uit: vervangen gebeurt zonder vraag.",
    dataTypes: "Soorten gegevens",
    typeSwitch: (label) => `${label} vervangen`,
    thisTab: "Dit tabblad",
    checking: "Even kijken…",
    unsupported: "Waakhond werkt op chatgpt.com en claude.ai. Open een van die sites in dit tabblad.",
    tabStatus: (site, remembered, replaced) =>
      `${site}: ${remembered === 1 ? "1 waarde" : `${remembered} waarden`} in het geheugen, ${replaced} keer vervangen.`,
    forget: "Vergeet alles in dit tabblad",
    footer: "100% lokaal. Waakhond doet geen netwerkverzoeken en slaat alleen deze instellingen op.",
  },
};

export const STRINGS: Readonly<Record<Language, Strings>> = { en, nl };

/** "auto" follows the browser: Dutch for nl-*, English for everything else. */
export function resolveLanguage(setting: LanguageSetting, browserLanguage: string): Language {
  if (setting !== "auto") return setting;
  return browserLanguage.toLowerCase().startsWith("nl") ? "nl" : "en";
}
