import { describe, expect, it } from "vitest";
import { calculateGpa, roundHalfUp, type GpaRecord } from "@/server/domain/gpa";
import type { GradingPolicy } from "@/server/domain/grading";

// Synthetic policy of the worked example in the requirements: A=4, B=3, C=2, F=0.
const DEMO: GradingPolicy = {
  name: "Synthetic demo policy",
  version: 1,
  passingPointsX100: 100,
  bands: [
    { minPct: 90, letter: "A", pointsX100: 400 },
    { minPct: 80, letter: "B", pointsX100: 300 },
    { minPct: 70, letter: "C", pointsX100: 200 },
    { minPct: 0, letter: "F", pointsX100: 0 },
  ],
};

const example: GpaRecord[] = [
  { courseCode: "SA", semester: 1, credits: 5, letter: "A" },
  { courseCode: "DB", semester: 1, credits: 5, letter: "B" },
  { courseCode: "RM", semester: 1, credits: 3, letter: "A" },
];

describe("calculateGpa (FR-06)", () => {
  it("UT-01 worked example gives 3.62 with 13 earned credits", () => {
    const r = calculateGpa(example, DEMO);
    expect(r.cumulativeGpa).toBe(3.62);
    expect(r.semesters[0].weightedX100).toBe(4700);
    expect(r.earnedCredits).toBe(13);
  });

  it("UT-02 is deterministic", () => {
    expect(calculateGpa(example, DEMO)).toEqual(calculateGpa(example, DEMO));
  });

  it("UT-03 returns null, not 0.00, when nothing is graded", () => {
    expect(calculateGpa([], DEMO).cumulativeGpa).toBeNull();
    const pendingOnly = calculateGpa([{ courseCode: "X", semester: 1, credits: 5, letter: null }], DEMO);
    expect(pendingOnly.cumulativeGpa).toBeNull();
    expect(pendingOnly.pendingCredits).toBe(5);
  });

  it("UT-05 failed course stays in the denominator", () => {
    const r = calculateGpa([...example, { courseCode: "F1", semester: 1, credits: 2, letter: "F" }], DEMO);
    expect(r.cumulativeGpa).toBe(3.13);
    expect(r.earnedCredits).toBe(13);
    expect(r.gradedCredits).toBe(15);
  });

  it("UT-06 pending course is excluded", () => {
    const r = calculateGpa([...example, { courseCode: "P1", semester: 1, credits: 2, letter: null }], DEMO);
    expect(r.cumulativeGpa).toBe(3.62);
    expect(r.pendingCredits).toBe(2);
  });

  it("UT-07 grade outside the policy is excluded with a warning", () => {
    const r = calculateGpa([...example, { courseCode: "Z", semester: 1, credits: 5, letter: "A-" }], DEMO);
    expect(r.cumulativeGpa).toBe(3.62);
    expect(r.warnings[0]).toMatch(/not in Synthetic demo policy/);
  });

  it("UT-08 cumulative GPA is recomputed, not averaged (3.40, not 2.81)", () => {
    const r = calculateGpa([...example, { courseCode: "C2", semester: 2, credits: 2, letter: "C" }], DEMO);
    expect(r.semesters.map((s) => s.semesterGpa)).toEqual([3.62, 2.0]);
    expect(r.semesters[1].cumulativeGpa).toBe(3.4);
  });

  it("UT-09 rounds half-up", () => {
    expect(roundHalfUp(3335, 1000)).toBe(3.34);
    expect(roundHalfUp(3334, 1000)).toBe(3.33);
    expect(roundHalfUp(1, 0)).toBeNull();
  });

  it("UT-10 warns about a retake", () => {
    const r = calculateGpa(
      [
        { courseCode: "DB", semester: 1, credits: 5, letter: "F" },
        { courseCode: "DB", semester: 2, credits: 5, letter: "B" },
      ],
      DEMO,
    );
    expect(r.warnings.some((w) => w.includes("retake"))).toBe(true);
  });

  it("UT-11 orders semesters and returns the policy version", () => {
    const r = calculateGpa(
      [
        { courseCode: "B", semester: 2, credits: 5, letter: "B" },
        { courseCode: "A", semester: 1, credits: 5, letter: "A" },
      ],
      DEMO,
    );
    expect(r.semesters.map((s) => s.semester)).toEqual([1, 2]);
    expect(r.policy).toEqual({ name: "Synthetic demo policy", version: 1 });
  });
});
