import { NextResponse } from "next/server";
import { z } from "zod";
import { createSessionToken, SESSION_COOKIE, SESSION_TTL_SECONDS } from "@/server/auth/session";
import { errorResponse } from "@/server/auth/http";
import { homePathFor } from "@/server/domain/policies";
import { verifyCredentials } from "@/server/services/auth";

const Body = z.object({ email: z.string().email().max(200), password: z.string().min(1).max(200) });

export async function POST(request: Request) {
  try {
    const { email, password } = Body.parse(await request.json());
    const user = await verifyCredentials(email, password);
    if (!user) return NextResponse.json({ error: "Incorrect e-mail or password" }, { status: 401 });
    const response = NextResponse.json({ redirectTo: homePathFor(user.role) });
    response.cookies.set(SESSION_COOKIE, await createSessionToken(user.id), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: SESSION_TTL_SECONDS,
    });
    return response;
  } catch (error) {
    return errorResponse(error);
  }
}
