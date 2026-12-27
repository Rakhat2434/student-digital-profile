/**
 * Credit-weighted GPA. Pure module: no database access, same input -> same output.
 *
 * GPA = Σ(points_i × credits_i) / Σ credits_i over graded records.
 * - pending records (no letter) are excluded and their credits reported separately;
 * - failed records stay in the denominator but add no earned credits;
 * - cumulative GPA is recomputed from all records, never averaged from rounded
 *   semester values;
 * - only the final value is rounded half-up to two decimals;
 * - with no graded record the GPA is null ("not available"), never 0.00.
 */
import { GradingPolicy, LETTER_SCALE_V1, pointsForLetter } from "./grading";

export interface GpaRecord {
  courseCode: string;
  semester: number;
  credits: number;
  letter: string | null;
}

export interface SemesterGpa {
  semester: number;
  courses: number;
  gradedCredits: number;
  earnedCredits: number;
  pendingCredits: number;
  weightedX100: number;
  semesterGpa: number | null;
  cumulativeGpa: number | null;
}

export interface GpaResult {
  policy: { name: string; version: number };
  semesters: SemesterGpa[];
  cumulativeGpa: number | null;
  gradedCredits: number;
  earnedCredits: number;
  pendingCredits: number;
  warnings: string[];
}

/** Integer division of numerator/denominator rounded half-up to `places` decimals. */
export function roundHalfUp(numerator: number, denominator: number, places = 2): number | null {
  if (denominator === 0) return null;
  const scale = 10 ** places;
  const scaled = numerator * scale;
  const q = Math.floor(scaled / denominator);
  const remainder = scaled - q * denominator;
  return (remainder * 2 >= denominator ? q + 1 : q) / scale;
}

export function calculateGpa(records: GpaRecord[], policy: GradingPolicy = LETTER_SCALE_V1): GpaResult {
  const warnings: string[] = [];
  const bySemester = new Map<number, GpaRecord[]>();
  for (const r of [...records].sort((a, b) => a.semester - b.semester)) {
    if (!bySemester.has(r.semester)) bySemester.set(r.semester, []);
    bySemester.get(r.semester)!.push(r);
  }

  const attempts = new Map<string, number>();
  let cumWeighted = 0;
  let cumCredits = 0;
  let totalEarned = 0;
  let totalPending = 0;
  const semesters: SemesterGpa[] = [];

  for (const [semester, list] of bySemester) {
    let weighted = 0;
    let graded = 0;
    let earned = 0;
    let pending = 0;
    for (const r of list) {
      if (r.letter === null || r.letter === "") {
        pending += r.credits;
        continue;
      }
      const points = pointsForLetter(r.letter, policy);
      if (points === null || r.credits <= 0) {
        warnings.push(`${r.courseCode} (semester ${semester}): grade "${r.letter}" is not in ${policy.name} v${policy.version}; excluded`);
        continue;
      }
      attempts.set(r.courseCode, (attempts.get(r.courseCode) ?? 0) + 1);
      weighted += points * r.credits;
      graded += r.credits;
      if (points >= policy.passingPointsX100) earned += r.credits;
    }
    cumWeighted += weighted;
    cumCredits += graded;
    totalEarned += earned;
    totalPending += pending;
    semesters.push({
      semester,
      courses: list.length,
      gradedCredits: graded,
      earnedCredits: earned,
      pendingCredits: pending,
      weightedX100: weighted,
      semesterGpa: roundHalfUp(weighted, graded * 100),
      cumulativeGpa: roundHalfUp(cumWeighted, cumCredits * 100),
    });
  }

  for (const [course, n] of attempts) {
    if (n > 1) warnings.push(`${course}: ${n} graded attempts; the retake rule is not approved yet (D-04)`);
  }

  return {
    policy: { name: policy.name, version: policy.version },
    semesters,
    cumulativeGpa: roundHalfUp(cumWeighted, cumCredits * 100),
    gradedCredits: cumCredits,
    earnedCredits: totalEarned,
    pendingCredits: totalPending,
    warnings,
  };
}
