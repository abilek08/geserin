import { NextResponse, type NextRequest } from "next/server";

export function middleware(request: NextRequest) {
  const host =
    request.headers.get("x-forwarded-host") ||
    request.headers.get("host") ||
    "";
  const { pathname } = request.nextUrl;

  // Lewati static assets, _next, api, dan file ber-ekstensi
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/api") ||
    pathname.includes(".")
  ) {
    return NextResponse.next();
  }

  const hostname = host.split(":")[0].toLowerCase();

  // 1. Subdomain Pelanggan (order / menu / pesan / shop)
  if (
    hostname.startsWith("order.") ||
    hostname.startsWith("menu.") ||
    hostname.startsWith("pesan.") ||
    hostname.startsWith("shop.")
  ) {
    // Larang akses ke portal internal dari domain publik pembeli
    if (pathname.startsWith("/admin") || pathname.startsWith("/kasir")) {
      return NextResponse.redirect(new URL("/order", request.url));
    }
    if (pathname === "/" || pathname === "/pesan") {
      return NextResponse.rewrite(new URL("/order", request.url));
    }
  }

  // 2. Subdomain Kasir (kasir.)
  if (hostname.startsWith("kasir.")) {
    if (pathname.startsWith("/admin")) {
      return NextResponse.redirect(new URL("https://admin.abilex.my.id", request.url));
    }
    if (pathname === "/") {
      return NextResponse.rewrite(new URL("/kasir", request.url));
    }
  }

  // 3. Subdomain Admin (admin.)
  if (hostname.startsWith("admin.")) {
    if (pathname === "/") {
      return NextResponse.rewrite(new URL("/admin", request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
