export type DecimalSeparator = "," | "." | "auto";

/**
 * Parse a localized money string into integer cents.
 *
 *   "1.234,56"  -> 123456   (es)
 *   "1,234.56"  -> 123456   (en)
 *   "-12,40 €"  -> -1240
 *   "(12.40)"   -> -1240    (accounting negative)
 *   "−8,99"     -> -899     (unicode minus)
 *
 * With `decimal: "auto"`, the last separator followed by 1–2 digits is the
 * decimal one. A lone separator followed by exactly 3 digits is treated as a
 * thousands separator, so pass an explicit `decimal` when you know the locale.
 */
export function parseAmount(input: string, decimal: DecimalSeparator = "auto"): number {
  let s = input.trim().replace(/[\s €$£]|EUR|USD|GBP/gi, "");
  if (!s) throw new Error(`Empty amount: "${input}"`);

  let negative = false;
  if (/^\(.*\)$/.test(s)) { negative = true; s = s.slice(1, -1); }
  s = s.replace(/−/g, "-");
  if (s.startsWith("-")) { negative = !negative; s = s.slice(1); }
  else if (s.startsWith("+")) { s = s.slice(1); }
  if (s.endsWith("-")) { negative = !negative; s = s.slice(0, -1); }

  let sep: "," | "." | null = null;
  if (decimal !== "auto") {
    sep = decimal;
  } else {
    const lastComma = s.lastIndexOf(",");
    const lastDot = s.lastIndexOf(".");
    const last = Math.max(lastComma, lastDot);
    if (last !== -1) {
      const digitsAfter = s.length - last - 1;
      const both = lastComma !== -1 && lastDot !== -1;
      if (both || digitsAfter !== 3) sep = s[last] as "," | ".";
    }
  }

  const thousands = sep === "," ? "." : ",";
  if (sep) s = s.split(thousands).join("");
  else s = s.replace(/[.,]/g, "");

  const parts = sep ? s.split(sep) : [s];
  const intPart = parts[0];
  // "1.850" with decimal "." is 1,85: extra trailing zeros are fine, real sub-cent digits are not.
  const fracPart = (parts[1] ?? "").replace(/(?<=\d{2})0+$/, "");
  if (parts.length > 2 || !/^\d+$/.test(intPart || "0") || !/^\d*$/.test(fracPart) || fracPart.length > 2) {
    throw new Error(`Invalid amount: "${input}"`);
  }
  const cents = Number(intPart || "0") * 100 + Number(fracPart.padEnd(2, "0") || "0");
  return negative ? -cents : cents;
}
