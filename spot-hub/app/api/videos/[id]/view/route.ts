import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!id.trim() || id.length > 512 || /[\p{Cc}/\\]/u.test(id)) {
    return Response.json({ error: "Nieprawidłowy identyfikator." }, { status: 400 });
  }
  if (request.headers.get("sec-fetch-site") === "cross-site") {
    return Response.json({ error: "Brak dostępu." }, { status: 403 });
  }
  try {
    const { data, error } = await createAdminClient().rpc("increment_video_view", { p_video_id: id });
    if (error) throw error;
    if (data === null) {
      return Response.json({ error: "Nie znaleziono filmu." }, { status: 404 });
    }
    if (!Number.isInteger(data)) throw new Error();
    return Response.json({ viewsCount: data });
  } catch {
    return Response.json({ error: "Nie udało się zapisać wyświetlenia." }, { status: 500 });
  }
}