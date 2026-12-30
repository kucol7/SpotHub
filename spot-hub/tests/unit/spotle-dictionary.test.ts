import { beforeEach, expect, it, vi } from "vitest";
import { normalizeWord } from "@/lib/spotle/dictionary";

const readFile = vi.hoisted(() => vi.fn<() => Promise<string>>());
vi.mock("node:fs/promises", () => ({ readFile }));

beforeEach(() => {
  vi.resetModules();
  readFile.mockReset().mockResolvedValue("KOTEK\r\nŻÓŁTY\n\nZAMEK");
});

it.each([
  [" kotek ", "KOTEK"], ["\tżółty\n", "ŻÓŁTY"], ["ąćęłńóśźż", "ĄĆĘŁŃÓŚŹŻ"],
  ["żółty".normalize("NFD"), "ŻÓŁTY"], ["", ""],
])("normalizeWord('%s')", (raw, expected) => {
  expect(normalizeWord(raw)).toBe(expected);
});

it.each(["kot", "koteki", "k0tek", "ko ek", "kotek!", "ko-ek"])("odrzuca '%s' bez czytania słownika", async word => {
  const { isValidPolishWord } = await import("@/lib/spotle/dictionary");
  expect(await isValidPolishWord(word)).toBe(false);
  expect(readFile).not.toHaveBeenCalled();
});

it("obsługuje CRLF i LF, współdzieli odczyt i zapamiętuje słownik", async () => {
  const { isValidPolishWord } = await import("@/lib/spotle/dictionary");
  expect(await Promise.all(["kotek", " żółty ", "zamek", "kotki"].map(isValidPolishWord))).toEqual([true, true, true, false]);
  expect(await isValidPolishWord("KOTEK")).toBe(true);
  expect(readFile).toHaveBeenCalledTimes(1);
});

it("pusty słownik oraz błąd odczytu nie blokują następnej próby", async () => {
  const { isValidPolishWord } = await import("@/lib/spotle/dictionary");
  readFile.mockResolvedValueOnce("\r\n").mockRejectedValueOnce(new Error("odczyt"));
  await expect(isValidPolishWord("KOTEK")).rejects.toThrow("Pusty słownik Spotle");
  await expect(isValidPolishWord("KOTEK")).rejects.toThrow("odczyt");
  expect(await isValidPolishWord("KOTEK")).toBe(true);
});