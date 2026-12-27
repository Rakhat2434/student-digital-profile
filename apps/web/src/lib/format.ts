export const gpa = (v: number | null | undefined) => (v === null || v === undefined ? "Not available" : v.toFixed(2));
export const pct = (v: number | null | undefined) => (v === null || v === undefined ? "Not available" : `${Math.round(v * 100)}%`);
export const signed = (v: number | null | undefined) => (v === null || v === undefined ? "—" : `${v > 0 ? "+" : ""}${v.toFixed(2)}`);

/** Synthetic semester numbers mapped to readable terms for the 2023 cohort calendar. */
export function semesterLabel(n: number, enrollmentYear?: number): string {
  if (!enrollmentYear) return `Semester ${n}`;
  const year = enrollmentYear + Math.floor(n / 2);
  return `${n % 2 === 1 ? "Fall" : "Spring"} ${year}`;
}

export const COMPONENT_LABEL: Record<string, string> = {
  academic: "Academic",
  behavioral: "Behavioural",
  research: "Research",
  professional: "Professional",
  social: "Social",
};

export const TREND_LABEL: Record<string, string> = { up: "Improving", down: "Declining", stable: "Stable", "n/a": "Not enough data" };
