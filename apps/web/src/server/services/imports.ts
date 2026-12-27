import "server-only";
import { Prisma } from "@prisma/client";
import { prisma } from "@/server/db/prisma";
import { HttpError, type CurrentUser } from "@/server/auth/guard";
import { canImportData } from "@/server/domain/policies";
import { cleanGrades, type CleaningResult, type CleanGradeRow } from "@/server/domain/cleaning";
import { readTable } from "./file-reader";

async function loadReference() {
  const [students, courses] = await Promise.all([
    prisma.studentProfile.findMany({ select: { id: true, studentCode: true } }),
    prisma.course.findMany({ select: { id: true, code: true, credits: true } }),
  ]);
  return {
    studentIds: new Map(students.map((s) => [s.studentCode, s.id])),
    courseIds: new Map(courses.map((c) => [c.code, c.id])),
    reference: {
      students: new Set(students.map((s) => s.studentCode)),
      courseCredits: new Map(courses.map((c) => [c.code, c.credits])),
    },
  };
}

export interface ImportPlan {
  created: number;
  updated: number;
  unchanged: number;
}

async function plan(rows: CleanGradeRow[], studentIds: Map<string, string>, courseIds: Map<string, string>) {
  const existing = await prisma.grade.findMany({
    where: { studentId: { in: [...new Set(rows.map((r) => studentIds.get(r.studentCode)!))] } },
    select: { id: true, studentId: true, courseId: true, semester: true, scorePct: true, credits: true, academicYear: true },
  });
  const byKey = new Map(existing.map((g) => [`${g.studentId}|${g.courseId}|${g.semester}`, g]));
  const toCreate: Prisma.GradeCreateManyInput[] = [];
  const toUpdate: { id: string; row: CleanGradeRow }[] = [];
  let unchanged = 0;
  for (const r of rows) {
    const studentId = studentIds.get(r.studentCode)!;
    const courseId = courseIds.get(r.courseCode)!;
    const old = byKey.get(`${studentId}|${courseId}|${r.semester}`);
    if (!old) {
      toCreate.push({ studentId, courseId, semester: r.semester, academicYear: r.academicYear, scorePct: r.scorePct, letter: r.letter, pointsX100: r.pointsX100, credits: r.credits });
    } else if (Number(old.scorePct) !== r.scorePct || old.credits !== r.credits || (r.academicYear !== null && old.academicYear !== r.academicYear)) {
      toUpdate.push({ id: old.id, row: r });
    } else unchanged++;
  }
  return { toCreate, toUpdate, unchanged };
}

/** Step 1: validate and clean, show what would change. Nothing is written. */
export async function previewGradesImport(actor: CurrentUser, filename: string, bytes: ArrayBuffer) {
  if (!canImportData(actor)) throw new HttpError(403, "Forbidden");
  const raw = await readTable(filename, bytes);
  const { reference, studentIds, courseIds } = await loadReference();
  const result = cleanGrades(raw, reference);
  const p = await plan(result.rows, studentIds, courseIds);
  return { filename, ...result, plan: { created: p.toCreate.length, updated: p.toUpdate.length, unchanged: p.unchanged } };
}

/**
 * Step 2: the administrator confirms; the same file is cleaned again (the
 * cleaning is deterministic) and written in one transaction with an import log.
 */
export async function commitGradesImport(actor: CurrentUser, filename: string, bytes: ArrayBuffer) {
  if (!canImportData(actor)) throw new HttpError(403, "Forbidden");
  const raw = await readTable(filename, bytes);
  const { reference, studentIds, courseIds } = await loadReference();
  const result: CleaningResult = cleanGrades(raw, reference);
  const p = await plan(result.rows, studentIds, courseIds);

  const batch = await prisma.$transaction(
    async (tx) => {
      const b = await tx.importBatch.create({
        data: {
          kind: "grades",
          filename,
          uploadedById: actor.userId,
          totalRows: result.summary.totalRows,
          accepted: result.summary.accepted,
          fixed: result.summary.fixed,
          rejected: result.summary.rejected,
          duplicatesRemoved: result.summary.duplicatesRemoved,
          created: p.toCreate.length,
          updated: p.toUpdate.length,
          unchanged: p.unchanged,
          issues: result.issues as unknown as Prisma.InputJsonValue,
        },
      });
      if (p.toCreate.length) await tx.grade.createMany({ data: p.toCreate.map((g) => ({ ...g, importBatchId: b.id })) });
      for (const u of p.toUpdate) {
        await tx.grade.update({
          where: { id: u.id },
          data: { scorePct: u.row.scorePct, letter: u.row.letter, pointsX100: u.row.pointsX100, credits: u.row.credits, academicYear: u.row.academicYear ?? undefined, importBatchId: b.id },
        });
      }
      return b;
    },
    { timeout: 30_000 },
  );
  return { batchId: batch.id, summary: result.summary, plan: { created: p.toCreate.length, updated: p.toUpdate.length, unchanged: p.unchanged } };
}

export async function listImportBatches(actor: CurrentUser) {
  if (!canImportData(actor)) throw new HttpError(403, "Forbidden");
  return prisma.importBatch.findMany({
    orderBy: { createdAt: "desc" },
    take: 20,
    select: { id: true, filename: true, createdAt: true, totalRows: true, accepted: true, fixed: true, rejected: true, duplicatesRemoved: true, created: true, updated: true, unchanged: true, uploadedBy: { select: { name: true } } },
  });
}
