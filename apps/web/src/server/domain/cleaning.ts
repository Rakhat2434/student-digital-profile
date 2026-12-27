/**
 * Validation and cleaning of an uploaded grades table (modules 01-02).
 *
 * Every input row ends in exactly one state:
 *   accepted  - valid as uploaded;
 *   fixed     - valid after an automatic, documented correction;
 *   duplicate - exact repeat of an earlier row, dropped;
 *   rejected  - cannot be trusted, nothing from it is imported.
 * Each correction or rejection is logged with its source line, so the numbers
 * of the import report can always be explained. Pure module: no database.
 */
import { GradingPolicy, LETTER_SCALE_V1, bandForScore } from "./grading";

export const REQUIRED_COLUMNS = ["student_id", "course_code", "semester", "score_pct"] as const;
export const OPTIONAL_COLUMNS = ["academic_year", "letter", "gpa_points", "credits"] as const;
export const MAX_SEMESTER = 8;

export type IssueAction = "fixed" | "rejected" | "removed";

export interface ImportIssue {
  row: number;
  field: string;
  code: string;
  message: string;
  action: IssueAction;
}

export interface CleanGradeRow {
  studentCode: string;
  courseCode: string;
  semester: number;
  academicYear: string | null;
  scorePct: number;
  letter: string;
  pointsX100: number;
  credits: number;
  sourceRow: number;
}

export interface CleaningSummary {
  totalRows: number;
  imported: number;
  accepted: number;
  fixed: number;
  rejected: number;
  duplicatesRemoved: number;
}

export interface CleaningResult {
  summary: CleaningSummary;
  rows: CleanGradeRow[];
  issues: ImportIssue[];
  issuesByCode: Record<string, number>;
}

export interface Reference {
  /** Known student codes; an empty set disables the check. */
  students: Set<string>;
  /** Course code -> credits; an empty map disables the check. */
  courseCredits: Map<string, number>;
}

export class SchemaError extends Error {}

type RawRow = Record<string, unknown>;

const isBlank = (v: unknown) => v === null || v === undefined || String(v).trim() === "";

function parseNumber(v: unknown): { value: number | null; comma: boolean } {
  let text = String(v).trim();
  const comma = text.includes(",") && !text.includes(".");
  if (comma) text = text.replace(",", ".");
  if (!/^[-+]?\d+(\.\d+)?$/.test(text)) return { value: null, comma: false };
  return { value: Number(text), comma };
}

export function normaliseHeader(h: string): string {
  return h.replace(/^\uFEFF/, "").trim().toLowerCase().replace(/\s+/g, "_");
}

export function checkColumns(headers: string[]): void {
  const set = new Set(headers.map(normaliseHeader));
  const missing = REQUIRED_COLUMNS.filter((c) => !set.has(c));
  if (missing.length) throw new SchemaError(`Missing required column(s): ${missing.join(", ")}`);
}

export function cleanGrades(
  rawRows: RawRow[],
  reference: Reference,
  policy: GradingPolicy = LETTER_SCALE_V1,
): CleaningResult {
  const rows = rawRows.map((r) => {
    const out: RawRow = {};
    for (const [k, v] of Object.entries(r)) out[normaliseHeader(k)] = v;
    return out;
  });
  if (rows.length === 0) throw new SchemaError("The file has no data rows");
  checkColumns(Object.keys(rows[0]));

  const issues: ImportIssue[] = [];
  const candidates: { row: CleanGradeRow; issues: ImportIssue[] }[] = [];
  let rejected = 0;

  rows.forEach((raw, i) => {
    const result = cleanRow(i + 2, raw, reference, policy);
    if (result.ok) candidates.push({ row: result.row, issues: result.issues });
    else {
      rejected++;
      issues.push(...result.issues);
    }
  });

  // Duplicates by (student, course, semester)
  const groups = new Map<string, { row: CleanGradeRow; issues: ImportIssue[] }[]>();
  for (const c of candidates) {
    const key = `${c.row.studentCode}|${c.row.courseCode}|${c.row.semester}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(c);
  }

  const kept: CleanGradeRow[] = [];
  let accepted = 0;
  let fixed = 0;
  let duplicatesRemoved = 0;
  for (const items of groups.values()) {
    const first = items[0];
    const same = (r: CleanGradeRow) =>
      r.scorePct === first.row.scorePct && r.credits === first.row.credits && r.academicYear === first.row.academicYear;
    if (items.slice(1).some((it) => !same(it.row))) {
      const lines = items.map((it) => it.row.sourceRow).join(", ");
      for (const it of items) {
        issues.push({
          row: it.row.sourceRow,
          field: "score_pct",
          code: "conflicting_duplicate",
          message: `Rows ${lines} give different results for ${first.row.studentCode} / ${first.row.courseCode} / semester ${first.row.semester}`,
          action: "rejected",
        });
      }
      rejected += items.length;
      continue;
    }
    for (const it of items.slice(1)) {
      issues.push({
        row: it.row.sourceRow,
        field: "*",
        code: "duplicate",
        message: `Repeats row ${first.row.sourceRow}; dropped`,
        action: "removed",
      });
      duplicatesRemoved++;
    }
    issues.push(...first.issues);
    if (first.issues.length) fixed++;
    else accepted++;
    kept.push(first.row);
  }

  kept.sort((a, b) => a.sourceRow - b.sourceRow);
  issues.sort((a, b) => a.row - b.row || a.field.localeCompare(b.field));
  const issuesByCode: Record<string, number> = {};
  for (const is of issues) issuesByCode[is.code] = (issuesByCode[is.code] ?? 0) + 1;

  return {
    summary: {
      totalRows: rows.length,
      imported: accepted + fixed,
      accepted,
      fixed,
      rejected,
      duplicatesRemoved,
    },
    rows: kept,
    issues,
    issuesByCode,
  };
}

type RowResult = { ok: true; row: CleanGradeRow; issues: ImportIssue[] } | { ok: false; issues: ImportIssue[] };

function cleanRow(rowNo: number, raw: RawRow, ref: Reference, policy: GradingPolicy): RowResult {
  const issues: ImportIssue[] = [];
  const fix = (field: string, code: string, message: string) =>
    issues.push({ row: rowNo, field, code, message, action: "fixed" });
  const reject = (field: string, code: string, message: string): RowResult => {
    issues.push({ row: rowNo, field, code, message, action: "rejected" });
    return { ok: false, issues };
  };

  for (const col of REQUIRED_COLUMNS) {
    if (isBlank(raw[col])) return reject(col, "missing_value", `Required value '${col}' is empty`);
  }

  const idRaw = String(raw.student_id);
  const studentCode = idRaw.trim().toUpperCase();
  if (studentCode !== idRaw) fix("student_id", "id_format", `'${idRaw}' normalised to '${studentCode}'`);
  if (ref.students.size && !ref.students.has(studentCode))
    return reject("student_id", "unknown_student", `Student '${studentCode}' does not exist`);

  const courseRaw = String(raw.course_code);
  const courseCode = courseRaw.trim().toUpperCase();
  if (courseCode !== courseRaw) fix("course_code", "code_format", `'${courseRaw}' normalised to '${courseCode}'`);
  if (ref.courseCredits.size && !ref.courseCredits.has(courseCode))
    return reject("course_code", "unknown_course", `Course '${courseCode}' does not exist`);

  const sem = parseNumber(raw.semester);
  if (sem.value === null || !Number.isInteger(sem.value))
    return reject("semester", "invalid_number", `Semester '${raw.semester}' is not a whole number`);
  const semester = sem.value;
  if (semester < 1 || semester > MAX_SEMESTER)
    return reject("semester", "out_of_range", `Semester ${semester} is outside 1-${MAX_SEMESTER}`);

  const score = parseNumber(raw.score_pct);
  if (score.value === null) return reject("score_pct", "invalid_number", `Score '${raw.score_pct}' is not a number`);
  if (score.comma) fix("score_pct", "decimal_comma", `Decimal comma in '${raw.score_pct}' replaced with a point`);
  if (score.value < 0 || score.value > 100)
    return reject("score_pct", "out_of_range", `Score ${score.value} is outside 0-100`);

  const band = bandForScore(score.value, policy);
  if (!isBlank(raw.letter)) {
    const letter = String(raw.letter).trim().toUpperCase();
    if (!policy.bands.some((b) => b.letter === letter))
      fix("letter", "letter_unknown", `Unknown letter '${raw.letter}' replaced with ${band.letter}`);
    else if (letter !== band.letter)
      fix("letter", "letter_mismatch", `Letter ${letter} does not match score ${score.value}; set to ${band.letter}`);
  } else {
    fix("letter", "letter_derived", `Letter derived from score: ${band.letter}`);
  }

  if (!isBlank(raw.gpa_points)) {
    const p = parseNumber(raw.gpa_points);
    if (p.value === null || Math.abs(Math.round(p.value * 100) - band.pointsX100) > 0)
      fix("gpa_points", "points_mismatch", `Grade points '${raw.gpa_points}' set to ${(band.pointsX100 / 100).toFixed(2)}`);
  }

  let credits: number | null = null;
  if (!isBlank(raw.credits)) {
    const c = parseNumber(raw.credits);
    if (c.value === null || c.value <= 0 || !Number.isInteger(c.value))
      return reject("credits", "invalid_number", `Credits '${raw.credits}' must be a positive whole number`);
    credits = c.value;
  }
  const catalogue = ref.courseCredits.get(courseCode);
  if (catalogue !== undefined) {
    if (credits === null) fix("credits", "credits_derived", `Credits taken from the course catalogue: ${catalogue}`);
    else if (credits !== catalogue)
      return reject("credits", "credits_mismatch", `Credits ${credits} differ from the catalogue value ${catalogue} for ${courseCode}`);
    credits = catalogue;
  }
  if (credits === null) return reject("credits", "missing_value", "Credits are empty and the course is not in the catalogue");

  return {
    ok: true,
    issues,
    row: {
      studentCode,
      courseCode,
      semester,
      academicYear: isBlank(raw.academic_year) ? null : String(raw.academic_year).trim(),
      scorePct: Math.round(score.value * 100) / 100,
      letter: band.letter,
      pointsX100: band.pointsX100,
      credits,
      sourceRow: rowNo,
    },
  };
}
