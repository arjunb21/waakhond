/**
 * Checksum validators. These are what make the structured detectors precise:
 * a random 9-digit number passes the elfproef only about 1 time in 11, and a
 * random IBAN-shaped string passes mod-97 only about 1 time in 97.
 */

/**
 * The Dutch "elfproef" (11-check) for a burgerservicenummer.
 * Digits d1..d9 are weighted 9,8,7,6,5,4,3,2,-1; the sum must be divisible by 11.
 * An 8-digit BSN is a 9-digit BSN with a leading zero.
 */
export function isValidBsn(input: string): boolean {
  const digits = input.replace(/[.\s]/g, "");
  if (!/^\d{8,9}$/.test(digits)) return false;
  const padded = digits.padStart(9, "0");
  if (padded === "000000000") return false;

  let sum = 0;
  for (let i = 0; i < 8; i++) {
    sum += Number(padded[i]) * (9 - i);
  }
  sum -= Number(padded[8]);
  return sum % 11 === 0;
}

/** IBAN lengths for SEPA countries (ISO 13616 registry). */
const IBAN_LENGTHS: Readonly<Record<string, number>> = {
  AD: 24, AT: 20, BE: 16, BG: 22, CH: 21, CY: 28, CZ: 24, DE: 22, DK: 18, EE: 20,
  ES: 24, FI: 18, FR: 27, GB: 22, GI: 23, GR: 27, HR: 21, HU: 28, IE: 22, IS: 26,
  IT: 27, LI: 21, LT: 20, LU: 20, LV: 21, MC: 27, MT: 31, NL: 18, NO: 15, PL: 28,
  PT: 25, RO: 24, SE: 24, SI: 19, SK: 24, SM: 27, VA: 22,
};

/**
 * ISO 7064 mod-97-10 check used by IBANs: move the first four characters to
 * the end, replace letters by numbers (A=10 ... Z=35), and the result mod 97
 * must be 1. Computed piecewise so it never needs big integers.
 */
export function isValidIban(input: string): boolean {
  const iban = input.replace(/\s/g, "").toUpperCase();
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(iban)) return false;

  const country = iban.slice(0, 2);
  const expectedLength = IBAN_LENGTHS[country];
  if (expectedLength === undefined || iban.length !== expectedLength) return false;

  const rearranged = iban.slice(4) + iban.slice(0, 4);
  let remainder = 0;
  for (const ch of rearranged) {
    const value = ch >= "A" ? ch.charCodeAt(0) - 55 : Number(ch);
    remainder = (remainder * (value >= 10 ? 100 : 10) + value) % 97;
  }
  return remainder === 1;
}
