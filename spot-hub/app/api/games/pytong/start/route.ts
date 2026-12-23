import { randomInt } from "node:crypto";
import { GRID_SIZE } from "@/lib/pytong/config";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST() {
  const db = await createClient();
  const { data: { user } } = await db.auth.getUser();
  if (!user) return Response.json({ error: "Zaloguj się ponownie." }, { status: 401 });
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()) {
    return Response.json({ error: "Brak klucza serwerowego Supabase. Skontaktuj się z administratorem." }, { status: 503 });
  }
  const { data, error } = await createAdminClient().rpc("pytong_start", {
    p_user: user.id, p_seed: randomInt(2 ** 32), p_size: GRID_SIZE,
  });
  if (error || !data) return Response.json({ error: "Nie udało się rozpocząć gry." }, { status: 503 });
  if (data.limited) return Response.json({ error: "Odczekaj kilka sekund." }, { status: 429 });
  return Response.json(data);
}