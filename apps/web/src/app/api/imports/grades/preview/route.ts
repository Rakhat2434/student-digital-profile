import { NextResponse } from "next/server";
import { requireApiUser } from "@/server/auth/guard";
import { previewGradesImport } from "@/server/services/imports";
import { importError, readUpload } from "../upload";

/** POST multipart file -> cleaning report and planned changes. Nothing is stored. */
export async function POST(request: Request) {
  try {
    const user = await requireApiUser(["ADMIN"]);
    const { filename, bytes } = await readUpload(request);
    return NextResponse.json(await previewGradesImport(user, filename, bytes));
  } catch (error) {
    return importError(error);
  }
}
