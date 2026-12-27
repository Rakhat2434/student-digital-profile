import { NextResponse } from "next/server";
import { requireApiUser } from "@/server/auth/guard";
import { errorResponse } from "@/server/auth/http";
import { listAdvisees } from "@/server/services/advisees";

export async function GET() {
  try {
    const user = await requireApiUser(["TEACHER"]);
    return NextResponse.json(await listAdvisees(user));
  } catch (error) {
    return errorResponse(error);
  }
}
