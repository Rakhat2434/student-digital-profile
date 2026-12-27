import { NextResponse } from "next/server";
import { requireApiUser } from "@/server/auth/guard";
import { errorResponse } from "@/server/auth/http";
import { getStudentProfile } from "@/server/services/profile";

/** GET /api/profiles/:code - digital profile; "me" for the signed-in student. */
export async function GET(_request: Request, context: { params: Promise<{ code: string }> }) {
  try {
    const user = await requireApiUser();
    const { code } = await context.params;
    const studentCode = code === "me" ? user.studentCode ?? "" : code.toUpperCase();
    return NextResponse.json(await getStudentProfile(user, studentCode));
  } catch (error) {
    return errorResponse(error);
  }
}
