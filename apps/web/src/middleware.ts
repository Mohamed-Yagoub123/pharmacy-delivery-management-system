import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";

const COOKIE_NAME = "pdms_token";

function getSecret() {
  return new TextEncoder().encode(process.env.JWT_SECRET || "dev-secret");
}

async function readRole(req: NextRequest) {
  const token =
    req.cookies.get(COOKIE_NAME)?.value ||
    req.headers.get("authorization")?.replace("Bearer ", "");
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getSecret());
    return {
      role: String(payload.role || ""),
      pharmacyId: (payload.pharmacyId as string | null) ?? null,
    };
  } catch {
    return null;
  }
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const session = await readRole(req);

  const isProtectedPage =
    pathname.startsWith("/admin") ||
    pathname.startsWith("/pharmacy") ||
    pathname.startsWith("/driver-portal");

  if (isProtectedPage && !session) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  if (pathname.startsWith("/admin") && session) {
    if (!["SUPER_ADMIN", "PHARMACY_ADMIN"].includes(session.role)) {
      return NextResponse.redirect(new URL("/pharmacy", req.url));
    }
  }

  if (pathname.startsWith("/pharmacy") && session) {
    if (session.role === "PHARMACY_ADMIN") {
      return NextResponse.redirect(new URL("/admin", req.url));
    }
    if (!["SUPER_ADMIN", "PHARMACY_STAFF"].includes(session.role)) {
      return NextResponse.redirect(new URL("/login", req.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/pharmacy/:path*", "/driver-portal/:path*"],
};
