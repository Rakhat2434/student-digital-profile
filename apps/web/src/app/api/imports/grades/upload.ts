import { NextResponse } from "next/server";
import { HttpError } from "@/server/auth/guard";
import { SchemaError } from "@/server/domain/cleaning";
import { errorResponse } from "@/server/auth/http";

export async function readUpload(request: Request): Promise<{ filename: string; bytes: ArrayBuffer }> {
  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!file || typeof file === "string") throw new HttpError(400, "Attach a .csv or .xlsx file in the 'file' field");
  return { filename: file.name, bytes: await file.arrayBuffer() };
}

export function importError(error: unknown) {
  if (error instanceof SchemaError) return NextResponse.json({ error: error.message }, { status: 422 });
  return errorResponse(error);
}
