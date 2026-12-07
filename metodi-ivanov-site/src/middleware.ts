import { NextResponse, type NextRequest } from "next/server";

/**
 * First line of defence for /admin: requests without a session cookie never reach admin pages.
 * Real authorisation (session validity) is enforced server-side in every admin page, action and route.
 */
export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (pathname === "/admin/login") return NextResponse.next();
  const has = req.cookies.has("mi_session") || req.cookies.has("__Host-mi_session");
  if (!has) {
    if (pathname.startsWith("/admin/api/")) return NextResponse.json({ error: "Неоторизиран достъп" }, { status: 401 });
    const url = req.nextUrl.clone();
    url.pathname = "/admin/login";
    url.search = "";
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = { matcher: ["/admin", "/admin/:path*"] };
