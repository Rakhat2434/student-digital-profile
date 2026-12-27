import { NextResponse } from "next/server";
import { requireApiUser } from "@/server/auth/guard";
import { errorResponse } from "@/server/auth/http";
import { listImportBatches } from "@/server/services/imports";

export async function GET() {
  try {
    const user = await requireApiUser(["ADMIN"]);
    return NextResponse.json(await listImportBatches(user));
  } catch (error) {
    return errorResponse(error);
  }
}
