import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { HttpError } from "./guard";

/** Maps known errors to JSON responses; never leaks stack traces. */
export function errorResponse(error: unknown): NextResponse {
  if (error instanceof HttpError) return NextResponse.json({ error: error.message }, { status: error.status });
  if (error instanceof ZodError) return NextResponse.json({ error: "Invalid input", details: error.flatten() }, { status: 400 });
  console.error(error);
  return NextResponse.json({ error: "Unexpected server error" }, { status: 500 });
}
