import { createHash } from "node:crypto";
import { minimumTime, replay, validTurns } from "@/lib/pytong/engine";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

function failure(error: string, status = 400) {
  return Response.json({ error }, { status });
}

async function readBody(request: Request) {
  const reader = request.body?.getReader();
  if (!reader) return null;
  const chunks: Uint8Array[] = [];
  let bytes = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return JSON.parse(Buffer.concat(chunks).toString());
    bytes += value.length;
    if (bytes > 512000) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
}

export async function POST(request: Request) {
  const db = await createClient();
  const { data: { user } } = await db.auth.getUser();
  if (!user) return failure("Zaloguj się ponownie.", 401);
  if (!request.headers.get("content-type")?.startsWith("application/json")) return failure("Nieprawidłowy format.", 415);
  const { sessionId, finalTick, turns } = await readBody(request).catch(() => null) ?? {};
  if (typeof sessionId !== "string" || !/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(sessionId) || !validTurns(finalTick, turns)) {
    return failure("Nieprawidłowy zapis ruchów.");
  }
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()) {
    return failure("Brak klucza serwerowego Supabase. Skontaktuj się z administratorem.", 503);
  }
  const admin = createAdminClient();
  const { data: session, error } = await admin.from("pytong_sessions").select("seed,grid_size,status,replay_hash")
    .eq("id", sessionId).eq("user_id", user.id).maybeSingle();
  if (error) return failure("Nie udało się sprawdzić sesji.", 503);
  const hash = createHash("sha256").update(JSON.stringify([finalTick, turns.map(({ tick, dir }) => [tick, dir])])).digest("hex");
  if (!session || (session.status !== "active" && !(session.status === "completed" && session.replay_hash === hash))) {
    return failure("Sesja jest nieaktywna.", 409);
  }
  const result = replay(session.seed, session.grid_size, finalTick, turns);
  const { data: status, error: writeError } = await admin.rpc("pytong_finish", {
    p_user: user.id, p_session: sessionId, p_result: result, p_min_ms: minimumTime(result?.duration ?? 0), p_hash: hash,
  });
  if (writeError) return failure("Nie udało się zapisać gry.", 503);
  if (status === "rejected") return failure("Weryfikacja przebiegu gry nie powiodła się.");
  if (status !== "completed" || !result) return failure("Sesja jest nieaktywna.", 409);
  const { data, error: rankingError } = await db.rpc("pytong_leaderboard");
  if (rankingError || !data) return failure("Nie udało się odświeżyć rankingu.", 503);
  return Response.json({ ...data, score: result.score });
}