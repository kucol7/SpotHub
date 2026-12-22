import { createClient } from "../../../lib/supabase/server";
import { isValidPolishWord, normalizeWord } from "../../../lib/spotle/dictionary";

function failure(error: string, status: number) {
  return Response.json({ error }, { status });
}

export async function POST(request: Request) {
  if (!request.headers.get("content-type")?.startsWith("application/json")) return failure("Nieprawidłowy format próby.", 415);
  const body = await request.json().catch(() => null);
  const guess = typeof body?.guess === "string" ? normalizeWord(body.guess) : "";
  if (!/^[A-ZĄĆĘŁŃÓŚŹŻ]{5}$/.test(guess) || !Number.isInteger(body.attempt) || body.attempt < 0 || body.attempt > 5 ||
      typeof body.date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(body.date)) {
    return failure("Nieprawidłowa próba Spotle.", 400);
  }
  const db = await createClient();
  const { data: { user } } = await db.auth.getUser();
  if (!user) return failure("Zaloguj się ponownie, aby zagrać w Spotle.", 401);
  const valid = await isValidPolishWord(guess).catch(() => null);
  const { data, error } = await db.rpc("spotle_submit", {
    p_guess: guess, p_date: body.date, p_attempt: body.attempt, p_in_dictionary: valid === true,
  });
  if (error || !data) return failure("Nie udało się sprawdzić próby Spotle. Odśwież stronę.", 503);
  if (data.invalidWord) {
    if (valid === null) return failure("Brak pliku słownika Spotle. Skontaktuj się z administratorem.", 503);
    if (valid) return failure("Słownik Spotle w bazie wymaga aktualizacji.", 503);
    return Response.json({ invalidWord: true, error: "Nie ma takiego słowa w słowniku" }, { status: 422 });
  }
  return Response.json(data);
}