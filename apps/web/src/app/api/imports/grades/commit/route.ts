import { NextResponse } from "next/server";
import { requireApiUser } from "@/server/auth/guard";
import { commitGradesImport } from "@/server/services/imports";
import { importError, readUpload } from "../upload";

/** POST the same file after the preview -> rows written in one transaction with an import log. */
export async function POST(request: Request) {
  try {
    const user = await requireApiUser(["ADMIN"]);
    const { filename, bytes } = await readUpload(request);
    return NextResponse.json(await commitGradesImport(user, filename, bytes));
  } catch (error) {
    return importError(error);
  }
}
