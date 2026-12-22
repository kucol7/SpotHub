import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

let dictionary: Promise<Set<string>> | undefined;

export function normalizeWord(word: string) {
  return word.trim().normalize("NFC").toLocaleUpperCase("pl-PL");
}

export async function isValidPolishWord(word: string) {
  const normalized = normalizeWord(word);
  if (!/^[A-ZĄĆĘŁŃÓŚŹŻ]{5}$/.test(normalized)) return false;
  dictionary ??= readFile(join(process.cwd(), "data", "polish-5-letter-words.txt"), "utf8")
    .then(text => {
      const words = new Set(text.split(/\r?\n/).filter(Boolean));
      if (!words.size) throw new Error("Pusty słownik Spotle");
      return words;
    }).catch(error => {
      dictionary = undefined;
      throw error;
    });
  return (await dictionary).has(normalized);
}