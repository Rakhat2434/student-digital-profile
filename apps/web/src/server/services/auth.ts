import "server-only";
import bcrypt from "bcryptjs";
import { prisma } from "@/server/db/prisma";

// Compared when the e-mail is unknown, so response time does not reveal registered e-mails.
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", 10);

/** Returns the user id, or null with one generic outcome for every failure. */
export async function verifyCredentials(email: string, password: string): Promise<{ id: string; role: "STUDENT" | "TEACHER" | "ADMIN" } | null> {
  const user = await prisma.user.findUnique({ where: { email: email.trim().toLowerCase() }, select: { id: true, role: true, active: true, passwordHash: true } });
  const ok = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !user.active || !ok) return null;
  return { id: user.id, role: user.role };
}
