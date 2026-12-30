import type { createClient } from "./client";

const taken = "Ta nazwa użytkownika jest już zajęta.";
const unavailable = "Nie udało się sprawdzić dostępności nazwy użytkownika. Spróbuj ponownie.";

export async function getUsernameAvailabilityError(
  supabase: ReturnType<typeof createClient>,
  username: string,
  ownId?: string,
): Promise<string | null> {
  try {
    const pattern = username.replace(/[\\%_]/g, "\\$&");
    let query = supabase.from("profiles").select("id").ilike("username", pattern);
    if (ownId) query = query.neq("id", ownId);
    const { data, error } = await query.limit(1).maybeSingle();
    if (error) return unavailable;
    return data ? taken : null;
  } catch {
    return unavailable;
  }
}

export function getProfileSaveError(error: { code: string; message: string }): string {
  const usernameConstraint = /"[^"]*username[^"]*"/i.test(error.message);
  if (usernameConstraint && error.code === "23505") return taken;
  if (usernameConstraint && error.code === "23514") return "Podana nazwa użytkownika jest niedozwolona.";
  return "Nie udało się zapisać danych profilu. Spróbuj ponownie.";
}