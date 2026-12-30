import { expect, it, vi } from "vitest";
import { createClient } from "@supabase/supabase-js";
import { validateUsername } from "@/lib/username";
import { getProfileSaveError, getUsernameAvailabilityError } from "@/lib/supabase/username";

it.each([
  "a", "1", "123456", "Pawel", "pawel", "PaWeL123", "editor", "me123", "a".repeat(32),
  "_", "a_b", "_Jan", "Jan_", "Jan__K", "edit_", "_".repeat(32),
])("preserves %s after trimming", (username) => {
  expect(validateUsername(` \t${username}\n `)).toEqual({ valid: true, username });
});

it.each(["", "   ", "\t\n"])('rejects empty input %j', (input) => {
  expect(validateUsername(input)).toEqual({ valid: false, error: "Podaj nazwę użytkownika." });
});

it.each([33, 100])("rejects %i characters without truncation", (length) => {
  expect(validateUsername("a".repeat(length))).toEqual({
    valid: false, error: "Nazwa użytkownika może mieć maksymalnie 32 znaki.",
  });
});

it.each([
  "ten co jajami dzwoni", "a\tb", "a\nb", "a_ b", "a-b", "a.b", "a!", "a@", "a%20b",
  "a/b", "a?", "a#", "Paweł", "ĄĆĘŁŃÓŚŹŻ", "日本語", "🔥",
])("rejects invalid characters in %j", (input) => {
  expect(validateUsername(input)).toEqual({
    valid: false, error: "Dozwolone są tylko litery A–Z i a–z, cyfry oraz podkreślenie (_).",
  });
});

it.each([
  ["jan_k", "jan\\_k", undefined],
  ["_Jan__K", "\\_Jan\\_\\_K", "my-id"],
] as const)("escapes every underscore in the availability query for %s", async (username, pattern, id) => {
  const fetch = vi.fn<typeof globalThis.fetch>().mockResolvedValue(Response.json([]));
  const client = createClient("https://example.test", "test", { global: { fetch } });
  expect(await getUsernameAvailabilityError(client, username, id)).toBeNull();
  const params = new URL(String(fetch.mock.calls[0][0])).searchParams;
  expect(params.get("username")).toBe(`ilike.${pattern}`);
  expect(params.get("id")).toBe(id ? `neq.${id}` : null);
});

it.each(["me", "edit", "catalog", "watchlist", "reviews", "security", "settings", "SeTtInGs"])(
  "reserves %s regardless of case",
  (name) => {
    for (const input of [name, ` ${name.toUpperCase()} `]) {
      expect(validateUsername(input)).toEqual({
        valid: false, error: "Ta nazwa użytkownika jest zarezerwowana.",
      });
    }
  },
);

it.each([
  ["23505", "profiles_username_lower_uidx", "Ta nazwa użytkownika jest już zajęta."],
  ["23514", "profiles_username_format_check", "Podana nazwa użytkownika jest niedozwolona."],
  ["23505", "profiles_email_key", "Nie udało się zapisać danych profilu. Spróbuj ponownie."],
])("maps %s for %s without exposing database errors", (code, constraint, expected) => {
  expect(getProfileSaveError({ code, message: `violates constraint "${constraint}"` })).toBe(expected);
});