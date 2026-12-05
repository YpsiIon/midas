export type DateFormat = "DD/MM/YYYY" | "MM/DD/YYYY" | "YYYY-MM-DD" | "auto";

const pad = (n: number) => String(n).padStart(2, "0");

function iso(y: number, m: number, d: number, raw: string): string {
  if (y < 100) y += 2000;
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) {
    throw new Error(`Invalid date: "${raw}"`);
  }
  return `${y}-${pad(m)}-${pad(d)}`;
}

/** Parse a statement date into ISO YYYY-MM-DD. Separators / - . are accepted. */
export function parseDate(raw: string, format: DateFormat = "auto"): string {
  const s = raw.trim().split(/[ T]/)[0];
  const parts = s.split(/[/.-]/).map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) throw new Error(`Invalid date: "${raw}"`);

  const fmt = format === "auto" ? (String(s.split(/[/.-]/)[0]).length === 4 ? "YYYY-MM-DD" : "DD/MM/YYYY") : format;
  if (fmt === "YYYY-MM-DD") return iso(parts[0], parts[1], parts[2], raw);
  if (fmt === "MM/DD/YYYY") return iso(parts[2], parts[0], parts[1], raw);
  return iso(parts[2], parts[1], parts[0], raw);
}

/** Norma 43 dates are YYMMDD. */
export function parseYYMMDD(raw: string): string {
  if (!/^\d{6}$/.test(raw)) throw new Error(`Invalid YYMMDD date: "${raw}"`);
  return iso(Number(raw.slice(0, 2)), Number(raw.slice(2, 4)), Number(raw.slice(4, 6)), raw);
}
