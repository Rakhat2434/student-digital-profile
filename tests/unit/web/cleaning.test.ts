import { describe, expect, it } from "vitest";
import { cleanGrades, SchemaError, type Reference } from "@/server/domain/cleaning";
import { readCsv } from "./helpers";

const students = readCsv("students.csv");
const courses = readCsv("courses.csv");
const reference: Reference = {
  students: new Set(students.map((s) => s.student_id)),
  courseCredits: new Map(courses.map((c) => [c.course_code, Number(c.credits)])),
};

describe("cleanGrades on the synthetic dirty export (FR-01..FR-06 of Task 1)", () => {
  const raw = readCsv("grades_raw_dirty.csv");
  const result = cleanGrades(raw, reference);
  const truth = new Map(
    readCsv("grades.csv").map((g) => [`${g.student_id}|${g.course_code}|${g.semester}`, g]),
  );

  it("accounts for every input row exactly once", () => {
    const s = result.summary;
    expect(s.totalRows).toBe(raw.length);
    expect(s.accepted + s.fixed + s.rejected + s.duplicatesRemoved).toBe(s.totalRows);
    expect(s.imported).toBe(result.rows.length);
  });

  it("removes injected duplicates", () => {
    // 8 rows were duplicated; one pair (S0036 / STA201) also got score 105,
    // so both copies are rejected as out of range and 7 duplicates remain.
    expect(result.summary.duplicatesRemoved).toBe(7);
    expect(result.issues.filter((i) => i.code === "out_of_range" && i.message.includes("105")).length).toBeGreaterThanOrEqual(2);
  });

  it("rejects missing and out-of-range scores with a reason", () => {
    expect(result.issuesByCode.out_of_range).toBeGreaterThanOrEqual(1);
    expect(result.issuesByCode.missing_value).toBeGreaterThanOrEqual(1);
    for (const issue of result.issues.filter((i) => i.action === "rejected")) {
      expect(issue.message.length).toBeGreaterThan(5);
    }
  });

  it("fixes decimal commas and malformed student IDs", () => {
    expect(result.issuesByCode.decimal_comma).toBeGreaterThanOrEqual(1);
    expect(result.issuesByCode.id_format).toBeGreaterThanOrEqual(1);
    expect(result.rows.every((r) => /^S\d{4}$/.test(r.studentCode))).toBe(true);
  });

  it("every imported row equals the clean source record", () => {
    for (const row of result.rows) {
      const t = truth.get(`${row.studentCode}|${row.courseCode}|${row.semester}`);
      expect(t, `${row.studentCode} ${row.courseCode}`).toBeDefined();
      expect(row.scorePct).toBeCloseTo(Number(t!.score_pct), 2);
      expect(row.letter).toBe(t!.letter);
      expect(row.pointsX100).toBe(Math.round(Number(t!.gpa_points) * 100));
      expect(row.credits).toBe(Number(t!.credits));
    }
  });
});

describe("cleanGrades edge cases", () => {
  const base = { student_id: "S0001", course_code: "MAT101", semester: "1", score_pct: "73.1", credits: "5" };

  it("rejects a file without required columns", () => {
    expect(() => cleanGrades([{ student_id: "S0001" }], reference)).toThrow(SchemaError);
  });

  it("rejects unknown students and courses", () => {
    const r = cleanGrades([{ ...base, student_id: "S9999" }, { ...base, course_code: "XXX999" }], reference);
    expect(r.summary.rejected).toBe(2);
    expect(Object.keys(r.issuesByCode).sort()).toEqual(["unknown_course", "unknown_student"]);
  });

  it("rejects credits that contradict the catalogue", () => {
    const r = cleanGrades([{ ...base, credits: "3" }], reference);
    expect(r.issues[0].code).toBe("credits_mismatch");
  });

  it("recomputes a letter that does not match the score", () => {
    const r = cleanGrades([{ ...base, letter: "A" }], reference);
    expect(r.rows[0].letter).toBe("C+");
    expect(r.issues[0].code).toBe("letter_mismatch");
  });

  it("rejects both rows of a conflicting duplicate", () => {
    const r = cleanGrades([base, { ...base, score_pct: "90" }], reference);
    expect(r.summary.rejected).toBe(2);
    expect(r.rows).toHaveLength(0);
  });

  it("accepts semicolon-style headers with spaces and BOM", () => {
    const r = cleanGrades([{ "\uFEFFStudent ID": "S0001", "Course Code": "MAT101", Semester: "1", "Score PCT": "73.1" }], reference);
    expect(r.summary.imported).toBe(1);
  });
});
