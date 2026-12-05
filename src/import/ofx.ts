/**
 * OFX / QFX importer: OFX 2.x (XML) and OFX 1.x (SGML, unclosed leaf tags).
 *
 * One file can contain several statements (bank and credit card), each with its
 * own account. Duplicate rules, from the edge cases contributed in issue #3:
 *
 *   - FITID is unique only within one account, so the dedupe key is
 *     (bank id, account id, FITID), never FITID alone.
 *   - Two movements with the same time and amount but different FITIDs are two
 *     movements.
 *   - The same FITID twice for the same account is one movement: the repeat is
 *     dropped with a warning.
 *   - Without a FITID, the importer falls back to the generic hash
 *     (account, date, amount, description, occurrence).
 */
import { parseAmount } from "./amount.ts";
import { assignHashes, fnv1a } from "./hash.ts";
import type { ImportAccount, ImportedTransaction, ImportResult } from "./types.ts";

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
const decode = (s: string) =>
  s.replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (m, e: string) =>
    e[0] === "#" ? String.fromCodePoint(e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : Number(e.slice(1))) : ENTITIES[e.toLowerCase()] ?? m);

/** Value of a leaf element. Works for <TAG>v</TAG> (XML) and <TAG>v (SGML). */
function field(block: string, tag: string): string | undefined {
  const m = block.match(new RegExp(`<${tag}>([^<\\r\\n]*)`, "i"));
  const v = m?.[1].trim();
  return v ? decode(v) : undefined;
}

/** All aggregate blocks <TAG>…</TAG>. OFX 1.x closes aggregates, so this works for both versions. */
function blocks(text: string, tag: string): string[] {
  return [...text.matchAll(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`, "gi"))].map((m) => m[1]);
}

/** OFX dates: YYYYMMDD[HHMMSS[.XXX]][[+-]TZ[:NAME]]. We keep the calendar date as posted. */
function ofxDate(raw: string): string {
  const m = raw.match(/^(\d{4})(\d{2})(\d{2})/);
  if (!m) throw new Error(`Invalid OFX date "${raw}"`);
  return `${m[1]}-${m[2]}-${m[3]}`;
}

/** The spec uses "." as decimal separator; some European banks emit ",". */
function ofxAmount(raw: string): number {
  return parseAmount(raw, raw.includes(",") && !raw.includes(".") ? "," : ".");
}

/** Real account numbers are masked to their last 4 digits; short labels are kept as-is. */
const mask = (id: string) => (id.length >= 8 ? `****${id.slice(-4)}` : id);

export function importOfx(text: string): ImportResult {
  const warnings: string[] = [];
  const accounts: ImportAccount[] = [];
  const out: ImportedTransaction[] = [];
  // Per account, across statement blocks: one file can repeat a statement for the same account.
  const fitidsByAccount = new Map<string, Set<string>>();

  const statements = [
    ...blocks(text, "STMTRS").map((b) => ({ b, from: "BANKACCTFROM" })),
    ...blocks(text, "CCSTMTRS").map((b) => ({ b, from: "CCACCTFROM" })),
  ];
  if (!statements.length) return { format: "ofx", transactions: [], warnings: ["No statements found in OFX file"] };

  for (const { b, from } of statements) {
    const acct = blocks(b, from)[0] ?? "";
    const bankId = field(acct, "BANKID") ?? "";
    const acctId = field(acct, "ACCTID") ?? "";
    if (!acctId) warnings.push("Statement without ACCTID: duplicates across accounts cannot be told apart");
    const accountKey = `${bankId}/${acctId}`;
    const ref = mask(acctId);

    const ledger = blocks(b, "LEDGERBAL")[0];
    const bal = ledger && field(ledger, "BALAMT");
    accounts.push({
      id: ref,
      currency: field(b, "CURDEF"),
      ...(bal ? { closing_balance_cents: ofxAmount(bal) } : {}),
    });

    const seenFitids = fitidsByAccount.get(accountKey) ?? new Set<string>();
    fitidsByAccount.set(accountKey, seenFitids);
    const withoutFitid: Omit<ImportedTransaction, "import_hash">[] = [];

    for (const t of blocks(b, "STMTTRN")) {
      try {
        const posted = field(t, "DTPOSTED");
        const amt = field(t, "TRNAMT");
        if (!posted || !amt) { warnings.push(`${ref}: transaction without DTPOSTED or TRNAMT, skipped`); continue; }
        const name = field(t, "NAME") ?? field(blocks(t, "PAYEE")[0] ?? "", "NAME") ?? "";
        const memo = field(t, "MEMO");
        const fitid = field(t, "FITID");
        const user = field(t, "DTUSER");

        const tx = {
          date: ofxDate(posted),
          ...(user && ofxDate(user) !== ofxDate(posted) ? { value_date: ofxDate(posted), date: ofxDate(user) } : {}),
          amount_cents: ofxAmount(amt),
          merchant: name || memo || field(t, "TRNTYPE") || "Unknown",
          ...(name && memo ? { comment: memo } : {}),
          account_ref: ref,
          source: "import" as const,
        };

        if (fitid) {
          if (seenFitids.has(fitid)) {
            warnings.push(`${ref}: FITID ${fitid} appears twice for the same account, repeat dropped`);
            continue;
          }
          seenFitids.add(fitid);
          out.push({ ...tx, external_id: fitid, import_hash: fnv1a(`ofx|${accountKey}|${fitid}`) });
        } else {
          withoutFitid.push(tx);
        }
      } catch (e) {
        warnings.push(`${ref}: ${(e as Error).message}, skipped`);
      }
    }
    out.push(...assignHashes(withoutFitid, accountKey));
  }

  out.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  return {
    format: "ofx",
    ...(accounts.length === 1 ? { account: accounts[0] } : {}),
    accounts,
    ...(accounts.length === 1 && accounts[0].closing_balance_cents !== undefined
      ? { closing_balance_cents: accounts[0].closing_balance_cents } : {}),
    transactions: out,
    warnings,
  };
}
