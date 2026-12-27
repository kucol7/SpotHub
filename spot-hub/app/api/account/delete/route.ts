import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

function failure(status: number, error = "Nie udało się usunąć konta. Spróbuj ponownie.") {
  return Response.json({ error }, { status });
}

export async function POST(request: Request) {
  if (request.headers.get("origin") !== new URL(request.url).origin) {
    return failure(403, "Niedozwolone żądanie.");
  }

  try {
    const supabase = await createClient();
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error || !user) {
      return failure(401, "Brak aktywnej sesji. Zaloguj się ponownie.");
    }

    const body = await request.json().catch(() => null);
    const password = body?.password;
    if (!user.email || typeof password !== "string" || !password || password.length > 1024) {
      return failure(400, "Podaj prawidłowe hasło do konta.");
    }

    const { data, error: verifyError } = await supabase.auth.signInWithPassword({
      email: user.email,
      password,
    });
    if (verifyError?.status === 429) {
      return failure(429, "Zbyt wiele prób. Spróbuj ponownie za chwilę.");
    }
    if (verifyError?.status && verifyError.status >= 500) return failure(500);
    if (verifyError || data.user?.id !== user.id) {
      return failure(401, "Nieprawidłowe hasło.");
    }

    const admin = createAdminClient();
    const avatars = admin.storage.from("avatars");
    while (true) {
      const { data: files, error: listError } = await avatars.list(user.id, {
        limit: 100,
        offset: 0,
      });
      if (listError || !files) return failure(500);
      if (!files.length) break;

      const paths = files.map((file) => `${user.id}/${file.name}`);
      const { data: removed, error: removeError } = await avatars.remove(paths);
      if (removeError || !removed?.length) return failure(500);
    }

    const { error: deleteError } = await admin.auth.admin.deleteUser(user.id);
    if (deleteError) return failure(500);

    await supabase.auth.signOut({ scope: "local" });
    return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return failure(500);
  }
}