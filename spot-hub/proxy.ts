import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const protectedPath = [
    "/profile", "/profile/me", "/profile/edit", "/profile/catalog",
    "/profile/watchlist", "/profile/security",
  ].includes(pathname);
  const hasSession = request.cookies.getAll().some(({ name }) =>
    /^sb-.+-auth-token(?:\.\d+)?$/.test(name),
  );
  if (!hasSession && !protectedPath) return NextResponse.next();

  let supabaseResponse = NextResponse.next({ request });
  const refreshHeaders = new Headers();

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );

          supabaseResponse = NextResponse.next({ request });

          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options),
          );

          Object.entries(headers).forEach(([key, value]) => {
            refreshHeaders.set(key, value);
            supabaseResponse.headers.set(key, value);
          });
        },
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if ((protectedPath && !user) || (user && pathname === "/login")) {
    const url = request.nextUrl.clone();
    url.pathname = user ? "/" : "/login";
    url.search = user ? "" : `?next=${encodeURIComponent(pathname)}`;
    const redirect = NextResponse.redirect(url, { headers: refreshHeaders });
    for (const cookie of supabaseResponse.cookies.getAll()) redirect.cookies.set(cookie);
    return redirect;
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|robots\\.txt$|manifest\\.webmanifest$|favicon\\.ico$|og-image\\.png$|api/search-index/?$|api/videos/|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
