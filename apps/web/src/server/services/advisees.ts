import "server-only";
import { HttpError, type CurrentUser } from "@/server/auth/guard";
import { canListAdvisees } from "@/server/domain/policies";
import { loadSummaries } from "./summaries";
import { prisma } from "@/server/db/prisma";

/** Students assigned to the advisor, with indicators and early-warning flags (FR-12, FR-15). */
export async function listAdvisees(actor: CurrentUser) {
  if (!canListAdvisees(actor)) throw new HttpError(403, "Forbidden");
  const ids = await prisma.studentProfile.findMany({ where: { advisorId: actor.userId }, select: { id: true } });
  const list = await loadSummaries({ studentIds: ids.map((i) => i.id) });
  return list.map((s) => ({
    studentCode: s.studentCode,
    name: s.name,
    group: s.groupCode,
    programme: s.programName,
    cumulativeGpa: s.gpa.cumulativeGpa,
    lastSemesterGpa: s.gpa.semesters.at(-1)?.semesterGpa ?? null,
    lastSemester: s.gpa.semesters.at(-1)?.semester ?? null,
    lastDelta: s.lastDelta,
    trend: s.trend,
    avgOnTime: s.avgOnTime,
    achievements: Math.round((s.components.research + s.components.professional + s.components.social) * 100) / 100,
    risks: s.risks,
  }));
}

export type AdviseeRow = Awaited<ReturnType<typeof listAdvisees>>[number];
