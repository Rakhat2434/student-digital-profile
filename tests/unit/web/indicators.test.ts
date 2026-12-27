import { describe, expect, it } from "vitest";
import { calculateGpa } from "@/server/domain/gpa";
import {
  componentIndex,
  linearSlope,
  onTimeRate,
  percentileRank,
  riskFlags,
  trendOf,
  type AchievementLike,
} from "@/server/domain/indicators";
import { readCsv } from "./helpers";

/**
 * Data accuracy check: the TypeScript services must reproduce the reference
 * indicators that the synthetic generator computed independently (Pandas).
 */
describe("indicators match expected_semester_indicators.csv (300 student-semesters)", () => {
  const grades = readCsv("grades.csv");
  const lms = readCsv("lms_activity.csv");
  const achievements = readCsv("achievements.csv");
  const expected = readCsv("expected_semester_indicators.csv");

  const byStudent = new Map<string, typeof grades>();
  for (const g of grades) {
    if (!byStudent.has(g.student_id)) byStudent.set(g.student_id, []);
    byStudent.get(g.student_id)!.push(g);
  }
  const gpa = new Map(
    [...byStudent].map(([id, rows]) => [
      id,
      calculateGpa(rows.map((r) => ({ courseCode: r.course_code, semester: Number(r.semester), credits: Number(r.credits), letter: r.letter }))),
    ]),
  );

  it("semester and cumulative GPA and credits", () => {
    const mismatches: string[] = [];
    for (const e of expected) {
      const s = gpa.get(e.student_id)!.semesters.find((x) => x.semester === Number(e.semester))!;
      if (s.semesterGpa !== Number(e.semester_gpa) || s.cumulativeGpa !== Number(e.cumulative_gpa) || s.gradedCredits !== Number(e.credits)) {
        mismatches.push(`${e.student_id}/${e.semester}: ${s.semesterGpa}/${s.cumulativeGpa} vs ${e.semester_gpa}/${e.cumulative_gpa}`);
      }
    }
    expect(mismatches).toEqual([]);
  });

  it("on-time rate", () => {
    const lmsMap = new Map(lms.map((l) => [`${l.student_id}|${l.semester}`, l]));
    for (const e of expected) {
      const l = lmsMap.get(`${e.student_id}|${e.semester}`)!;
      expect(onTimeRate(Number(l.assignments_total), Number(l.assignments_on_time))).toBe(Number(e.on_time_rate));
    }
  });

  it("confirmed achievement counts per component", () => {
    for (const e of expected) {
      for (const comp of ["research", "professional", "social"] as const) {
        const n = achievements.filter(
          (a) => a.student_id === e.student_id && Number(a.semester) === Number(e.semester) && a.component === comp && a.status === "confirmed",
        ).length;
        expect(n).toBe(Number(e[`${comp}_count`]));
      }
    }
  });
});

describe("indicator helpers", () => {
  const items: AchievementLike[] = [
    { component: "research", level: "international", status: "confirmed", semester: 2 },
    { component: "research", level: "city", status: "confirmed", semester: 3 },
    { component: "research", level: "national", status: "pending", semester: 3 },
    { component: "social", level: "university", status: "confirmed", semester: 1 },
  ];

  it("component index counts only confirmed items and weights by level", () => {
    expect(componentIndex(items, "research")).toBe(4.5);
    expect(componentIndex(items, "research", 2)).toBe(3);
    expect(componentIndex(items, "professional")).toBe(0);
  });

  it("slope and trend", () => {
    expect(linearSlope([{ x: 1, y: 2 }, { x: 2, y: 2.5 }, { x: 3, y: 3 }])).toBe(0.5);
    expect(linearSlope([{ x: 1, y: 3 }])).toBeNull();
    expect(trendOf(0.5)).toBe("up");
    expect(trendOf(-0.1)).toBe("down");
    expect(trendOf(0.01)).toBe("stable");
    expect(trendOf(null)).toBe("n/a");
  });

  it("percentile rank", () => {
    expect(percentileRank(3, [1, 2, 3, 4])).toBe(63);
    expect(percentileRank(5, [1, 2, 3, 4])).toBe(100);
    expect(percentileRank(1, [])).toBe(0);
  });

  it("on-time rate is not available without assignments", () => {
    expect(onTimeRate(0, 0)).toBeNull();
  });

  it("risk flags", () => {
    expect(riskFlags({ cumulativeGpa: 1.9, lastDelta: -0.4, lastOnTimeRate: 0.5 })).toHaveLength(3);
    expect(riskFlags({ cumulativeGpa: 3.1, lastDelta: 0.1, lastOnTimeRate: 0.9 })).toEqual([]);
  });
});
