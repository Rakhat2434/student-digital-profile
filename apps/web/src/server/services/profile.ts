import "server-only";
import { prisma } from "@/server/db/prisma";
import { HttpError, type CurrentUser } from "@/server/auth/guard";
import { canViewStudent } from "@/server/domain/policies";
import { COMPONENTS, percentileRank } from "@/server/domain/indicators";
import { loadSummaries, type StudentSummary } from "./summaries";

export const RADAR_AXES = ["academic", "behavioral", ...COMPONENTS] as const;
export type RadarAxis = (typeof RADAR_AXES)[number];

function axisValue(s: StudentSummary, axis: RadarAxis): number {
  if (axis === "academic") return s.gpa.cumulativeGpa ?? 0;
  if (axis === "behavioral") return s.avgOnTime ?? 0;
  return s.components[axis];
}

/** Full digital profile of one student, with access check (FR-02, FR-03, FR-07). */
export async function getStudentProfile(actor: CurrentUser, studentCode: string) {
  const student = await prisma.studentProfile.findUnique({
    where: { studentCode },
    select: {
      id: true,
      studentCode: true,
      enrollmentYear: true,
      advisorId: true,
      advisor: { select: { name: true } },
      user: { select: { name: true, email: true } },
      group: { select: { code: true, programName: true, programCode: true } },
      grades: {
        orderBy: [{ semester: "asc" }, { course: { code: "asc" } }],
        select: { semester: true, academicYear: true, scorePct: true, letter: true, pointsX100: true, credits: true, updatedAt: true, course: { select: { code: true, name: true } } },
      },
      achievements: { orderBy: { date: "desc" }, select: { id: true, component: true, type: true, title: true, level: true, date: true, semester: true, status: true } },
    },
  });
  // Same answer for "missing" and "forbidden" so IDs cannot be probed.
  if (!student || !canViewStudent(actor, { studentId: student.id, advisorId: student.advisorId })) {
    throw new HttpError(404, "Profile not found");
  }

  const cohort = await loadSummaries();
  const me = cohort.find((s) => s.studentId === student.id)!;
  const group = cohort.filter((s) => s.groupCode === me.groupCode);

  const radar = RADAR_AXES.map((axis) => {
    const population = cohort.map((s) => axisValue(s, axis));
    const groupAvg = Math.round(group.reduce((sum, s) => sum + percentileRank(axisValue(s, axis), population), 0) / group.length);
    return { axis, value: axisValue(me, axis), percentile: percentileRank(axisValue(me, axis), population), groupPercentile: groupAvg };
  });

  // Group average semester GPA, for the advisor's comparison line.
  const groupBySemester = new Map<number, number[]>();
  for (const s of group) for (const sem of s.gpa.semesters) if (sem.semesterGpa !== null) {
    if (!groupBySemester.has(sem.semester)) groupBySemester.set(sem.semester, []);
    groupBySemester.get(sem.semester)!.push(sem.semesterGpa);
  }

  const semesters = me.gpa.semesters.map((s) => {
    const g = groupBySemester.get(s.semester) ?? [];
    return {
      ...s,
      onTimeRate: me.onTimeBySemester.get(s.semester) ?? null,
      groupAvgGpa: g.length ? Math.round((g.reduce((a, b) => a + b, 0) / g.length) * 100) / 100 : null,
    };
  });

  return {
    student: {
      studentCode: student.studentCode,
      name: student.user.name,
      email: student.user.email,
      group: student.group.code,
      programme: student.group.programName,
      enrollmentYear: student.enrollmentYear,
      advisor: student.advisor?.name ?? null,
    },
    policy: me.gpa.policy,
    cumulativeGpa: me.gpa.cumulativeGpa,
    gradedCredits: me.gpa.gradedCredits,
    earnedCredits: me.gpa.earnedCredits,
    pendingCredits: me.gpa.pendingCredits,
    warnings: me.gpa.warnings,
    avgOnTime: me.avgOnTime,
    components: me.components,
    trend: { slope: me.slope, direction: me.trend, lastDelta: me.lastDelta },
    risks: me.risks,
    semesters,
    radar,
    records: student.grades.map((g) => ({
      semester: g.semester,
      academicYear: g.academicYear,
      courseCode: g.course.code,
      courseName: g.course.name,
      credits: g.credits,
      scorePct: Number(g.scorePct),
      letter: g.letter,
      points: g.pointsX100 / 100,
      updatedAt: g.updatedAt.toISOString(),
    })),
    achievements: student.achievements.map((a) => ({ ...a, date: a.date.toISOString().slice(0, 10) })),
    calculatedAt: new Date().toISOString(),
  };
}

export type StudentProfileView = Awaited<ReturnType<typeof getStudentProfile>>;
