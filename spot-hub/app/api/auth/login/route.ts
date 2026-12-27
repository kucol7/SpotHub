import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

function failure(status: number, error: string) {
  return Response.json({ error }, { status });
}

function invalidCredentials() {
  return failure(401, "Nieprawidłowy login lub hasło.");
}

function unavailable() {
  return failure(503, "Nie udało się zalogować. Spróbuj ponownie.");
}

export async function POST(request: Request) {
  if (request.headers.get("origin") !== new URL(request.url).origin) {
    return failure(403, "Niedozwolone żądanie.");
  }

  const body = await request.json().catch(() => null);
  const identifier = typeof body?.identifier === "string" ? body.identifier.trim() : "";
  const password = body?.password;
  if (
    !identifier || identifier.length > 320 ||
    typeof password !== "string" || !password || password.length > 1024
  ) {
    return failure(400, "Podaj prawidłowy login i hasło.");
  }

  try {
    let email = identifier;
    if (!identifier.includes("@")) {
      const admin = createAdminClient();
      const { data: profile, error } = await admin
        .from("profiles")
        .select("id")
        .eq("username", identifier)
        .maybeSingle();

      if (error) return unavailable();
      if (!profile?.id) return invalidCredentials();

      const { data, error: lookupError } = await admin.auth.admin.getUserById(profile.id);
      if (lookupError && lookupError.status !== 404) return unavailable();
      if (!data.user?.email) return invalidCredentials();
      email = data.user.email;
    }

    const supabase = await createClient();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error?.status === 429) {
      return failure(429, "Zbyt wiele prób. Spróbuj ponownie za chwilę.");
    }
    if (error) return error.status && error.status >= 500 ? unavailable() : invalidCredentials();

    return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return unavailable();
  }
}