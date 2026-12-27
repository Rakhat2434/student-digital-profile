import "server-only";
import { prisma } from "@/server/db/prisma";
import { calculateGpa, type GpaResult } from "@/server/domain/gpa";
import {
  COMPONENTS,
  componentIndex,
  linearSlope,
  onTimeRate,
  riskFlags,
  trendOf,
  type AchievementLike,
  type ComponentName,
  type Trend,
} from "@/server/domain/indicators";

export interface StudentSummary {
  studentId: string;
  studentCode: string;
  name: string;
  groupCode: string;
  programName: string;
  advisorId: string | null;
  gpa: GpaResult;
  onTimeBySemester: Map<number, number | null>;
  avgOnTime: number | null;
  components: Record<ComponentName, number>;
  slope: number | null;
  trend: Trend;
  lastDelta: number | null;
  risks: string[];
}

/**
 * Loads the records of the given students (or all) and computes their indicators
 * in memory with the pure domain functions. Three queries regardless of size.
 */
export async function loadSummaries(where: { studentIds?: string[] } = {}): Promise<StudentSummary[]> {
  const filter = where.studentIds ? { id: { in: where.studentIds } } : {};
  const students = await prisma.studentProfile.findMany({
    where: filter,
    orderBy: { studentCode: "asc" },
    select: {
      id: true,
      studentCode: true,
      advisorId: true,
      user: { select: { name: true } },
      group: { select: { code: true, programName: true } },
      grades: { select: { semester: true, credits: true, letter: true, course: { select: { code: true } } } },
      lmsActivity: { select: { semester: true, assignmentsTotal: true, assignmentsOnTime: true } },
      achievements: { select: { component: true, level: true, status: true, semester: true } },
    },
  });

  return students.map((s) => {
    const gpa = calculateGpa(
      s.grades.map((g) => ({ courseCode: g.course.code, semester: g.semester, credits: g.credits, letter: g.letter })),
    );
    const onTimeBySemester = new Map<number, number | null>();
    let total = 0;
    let onTime = 0;
    for (const l of s.lmsActivity) {
      onTimeBySemester.set(l.semester, onTimeRate(l.assignmentsTotal, l.assignmentsOnTime));
      total += l.assignmentsTotal;
      onTime += l.assignmentsOnTime;
    }
    const ach: AchievementLike[] = s.achievements.map((a) => ({ ...a, component: a.component as ComponentName }));
    const components = Object.fromEntries(COMPONENTS.map((c) => [c, componentIndex(ach, c)])) as Record<ComponentName, number>;
    const points = gpa.semesters.filter((x) => x.semesterGpa !== null).map((x) => ({ x: x.semester, y: x.semesterGpa! }));
    const slope = linearSlope(points);
    const lastDelta = points.length >= 2 ? Math.round((points[points.length - 1].y - points[points.length - 2].y) * 100) / 100 : null;
    const lastSem = gpa.semesters.at(-1)?.semester;
    const lastOnTime = lastSem !== undefined ? onTimeBySemester.get(lastSem) ?? null : null;
    return {
      studentId: s.id,
      studentCode: s.studentCode,
      name: s.user.name,
      groupCode: s.group.code,
      programName: s.group.programName,
      advisorId: s.advisorId,
      gpa,
      onTimeBySemester,
      avgOnTime: onTimeRate(total, onTime),
      components,
      slope,
      trend: trendOf(slope),
      lastDelta,
      risks: riskFlags({ cumulativeGpa: gpa.cumulativeGpa, lastDelta, lastOnTimeRate: lastOnTime }),
    };
  });
}
