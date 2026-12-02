const DIGITS = '০১২৩৪৫৬৭৮৯';

/** Converts western digits to Bengali digits, optionally zero-padded. */
export function bn(n: number | string, pad = 1): string {
  return String(n).padStart(pad, '0').replace(/\d/g, (d) => DIGITS[Number(d)]);
}

/** Bengali-digit money with South Asian grouping (১,০০,০০০). */
export function bnMoney(n: number): string {
  return bn(Math.round(n).toLocaleString('en-IN'));
}

/** Normalises Bengali digits in user input to western digits. */
export function toLatinDigits(s: string): string {
  return s.replace(/[০-৯]/g, (d) => String(DIGITS.indexOf(d)));
}
