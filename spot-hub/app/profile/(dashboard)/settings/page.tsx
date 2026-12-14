import { redirect } from "next/navigation";
import { createClient } from "../../../../lib/supabase/server";
import SettingsSection from "../../../../components/SettingsSection";

export const instant = false;

export default async function SettingsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const autoplay = user.user_metadata?.autoplay;
  const initialAutoplay = typeof autoplay === "boolean" ? autoplay : null;

  return <SettingsSection initialAutoplay={initialAutoplay} />;
}
