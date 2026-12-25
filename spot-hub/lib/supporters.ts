import { readFile } from "node:fs/promises";
import path from "node:path";

export type SupporterEntry = {
  username: string;
  amount: number;
};

const SUPPORTER_LINE =
  /^([^;|:]+?)[\s;|:]+(-?\d+(?:[.,]\d+)?)\s*(?:zł|zl|pln)?\s*$/i;

export function parseSupporters(raw: string): SupporterEntry[] {
  const normalized = raw.replace(/^\uFEFF/, "");
  const lines = normalized.split(/\r\n|\n|\r/);
  const parsed: SupporterEntry[] = [];

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    const match = trimmed.match(SUPPORTER_LINE);
    if (!match) continue;

    const username = match[1]
      .replace(/^@+/, "")
      .replace(/\s+/g, " ")
      .trim();
    if (!username) continue;

    const amount = Number(match[2].replace(",", "."));
    if (!Number.isFinite(amount) || amount < 0) continue;

    parsed.push({ username, amount });
  }

  return parsed
    .map((entry, index) => ({ entry, index }))
    .sort(
      (a, b) => b.entry.amount - a.entry.amount || a.index - b.index,
    )
    .map((item) => item.entry);
}

export async function readSupporters(): Promise<SupporterEntry[] | null> {
  try {
    const filePath = path.join(process.cwd(), "data", "wspierajacy.txt");
    const raw = await readFile(filePath, "utf8");
    return parseSupporters(raw);
  } catch {
    return null;
  }
}
