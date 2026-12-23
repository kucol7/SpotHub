import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const db = await createClient();
  const { data: { user } } = await db.auth.getUser();
  if (!user) return Response.json({ error: "Zaloguj się ponownie." }, { status: 401 });
  const scope = new URL(request.url).searchParams.get("scope") ?? "";
  if (!["", "best", "points"].includes(scope)) return Response.json({ error: "Nieznany ranking." }, { status: 400 });
  const { data, error } = await db.rpc("pytong_leaderboard", { p_scope: scope });
  if (error || !data) return Response.json({ error: "Nie udało się pobrać rankingu." }, { status: 503 });
  return Response.json(data, { headers: { "Cache-Control": "private, no-store" } });
}