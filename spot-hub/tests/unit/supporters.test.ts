import { expect, it } from "vitest";
import { parseSupporters } from "@/lib/supporters";

it.each(["", "\r\n ", "Jan -5 zł", "Jan zł", "@ 1", "Jan 1 USD"])("pomija '%s'", input => {
  expect(parseSupporters(input)).toEqual([]);
});

it.each([";", "|", ":", " "])("obsługuje separator '%s'", separator => {
  expect(parseSupporters(`\uFEFF@@Jan   Kowalski${separator}12,50 zł`)).toEqual([{ username: "Jan Kowalski", amount: 12.5 }]);
});

it("sortuje malejąco zachowując kolejność remisów i kwoty zerowe", () => {
  expect(parseSupporters("A 0\rB 12.50 PLN\r\n\nC 15 zl\nD 12,5")).toEqual([
    { username: "C", amount: 15 }, { username: "B", amount: 12.5 },
    { username: "D", amount: 12.5 }, { username: "A", amount: 0 },
  ]);
});