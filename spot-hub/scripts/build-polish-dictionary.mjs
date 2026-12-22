import { createReadStream } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createInterface } from "node:readline";

const source = process.argv[2];
if (!source) throw new Error("Podaj ścieżkę do slowa.txt ze słownika do gier SJP.pl");
const lines = createInterface({ input: createReadStream(source, "utf8"), crlfDelay: Infinity });
const words = new Set();
for await (const line of lines) {
  if (line.includes("�")) throw new Error("Sprawdź kodowanie pliku. Wymagany UTF-8.");
  const word = line.trim().normalize("NFC").toLocaleUpperCase("pl-PL");
  if (/^[A-ZĄĆĘŁŃÓŚŹŻ]{5}$/.test(word)) words.add(word);
}
if (!words.size) throw new Error("Nie znaleziono słów pięcioliterowych");
const directory = new URL("../data/", import.meta.url);
await mkdir(directory, { recursive: true });
const sorted = [...words].sort(new Intl.Collator("pl-PL").compare);
await writeFile(new URL("polish-5-letter-words.txt", directory), sorted.join("\n") + "\n", "utf8");
const batches = [];
for (let i = 0; i < sorted.length; i += 500) {
  const values = sorted.slice(i, i + 500).join(" ");
  batches.push(`insert into public.spotle_dictionary select unnest(string_to_array('${values}', ' '));`);
}
const template = await readFile(new URL("./spotle-template.sql", import.meta.url), "utf8");
await writeFile(new URL("../supabase/spotle_dictionary.sql", import.meta.url), template.replace("$words$", batches.join("\n")));
console.log(`Zapisano słów: ${words.size}`);