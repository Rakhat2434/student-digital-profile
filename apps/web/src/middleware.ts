import { NextResponse, type NextRequest } from "next/server";

// Navigation convenience only: real checks happen on the server for every request.
export function middleware(request: NextRequest) {
  if (!request.cookies.has("sdp_session")) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  return NextResponse.next();
}

export const config = { matcher: ["/student/:path*", "/teacher/:path*", "/admin/:path*"] };
