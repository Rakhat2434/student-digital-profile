import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/server/db/prisma";
import type { Actor, Role } from "@/server/domain/policies";
import { readSessionToken, SESSION_COOKIE } from "./session";

export interface CurrentUser extends Actor {
  name: string;
  email: string;
  studentCode?: string | null;
}

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

/** Reloads the account on every request, so deactivation takes effect at once. */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  const store = await cookies();
  const userId = await readSessionToken(store.get(SESSION_COOKIE)?.value);
  if (!userId) return null;
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, name: true, email: true, role: true, active: true, student: { select: { id: true, studentCode: true } } },
  });
  if (!user || !user.active) return null;
  return {
    userId: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    active: user.active,
    studentId: user.student?.id ?? null,
    studentCode: user.student?.studentCode ?? null,
  };
}

/** For pages: redirect to login or to the user's own workspace. */
export async function requirePageUser(roles?: Role[]): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (roles && !roles.includes(user.role)) redirect("/");
  return user;
}

/** For route handlers: throw 401/403 instead of redirecting. */
export async function requireApiUser(roles?: Role[]): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) throw new HttpError(401, "Not signed in");
  if (roles && !roles.includes(user.role)) throw new HttpError(403, "Forbidden");
  return user;
}
