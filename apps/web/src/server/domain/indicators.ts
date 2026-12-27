/**
 * Non-GPA indicators of the digital profile. Pure functions, no database access.
 *
 * - Behavioural: share of LMS assignments submitted on time.
 * - Research / professional / social: confirmed achievements weighted by level
 *   (draft weights from Task 1, still to be approved by the supervisor).
 * - Dynamics: change against the previous semester and least-squares slope.
 * - Comparison: percentile rank of a value within a population (cohort).
 */
import { roundHalfUp } from "./gpa";

export const COMPONENTS = ["research", "professional", "social"] as const;
export type ComponentName = (typeof COMPONENTS)[number];

export const LEVEL_WEIGHT: Record<string, number> = {
  university: 1,
  city: 1.5,
  national: 2,
  international: 3,
};

export interface AchievementLike {
  component: ComponentName;
  level: string;
  status: string;
  semester: number;
}

export function onTimeRate(total: number, onTime: number): number | null {
  if (total <= 0) return null;
  return roundHalfUp(Math.min(onTime, total), total);
}

/** Σ weight(level) over confirmed achievements of one component. */
export function componentIndex(items: AchievementLike[], component: ComponentName, upToSemester?: number): number {
  let sum = 0;
  for (const a of items) {
    if (a.status !== "confirmed" || a.component !== component) continue;
    if (upToSemester !== undefined && a.semester > upToSemester) continue;
    sum += LEVEL_WEIGHT[a.level] ?? 1;
  }
  return Math.round(sum * 100) / 100;
}

/** Least-squares slope of y over x; null with fewer than two points. */
export function linearSlope(points: { x: number; y: number }[]): number | null {
  if (points.length < 2) return null;
  const n = points.length;
  const mx = points.reduce((s, p) => s + p.x, 0) / n;
  const my = points.reduce((s, p) => s + p.y, 0) / n;
  let num = 0;
  let den = 0;
  for (const p of points) {
    num += (p.x - mx) * (p.y - my);
    den += (p.x - mx) ** 2;
  }
  if (den === 0) return null;
  return Math.round((num / den) * 1000) / 1000;
}

export type Trend = "up" | "down" | "stable" | "n/a";

/** A change smaller than 0.02 GPA points per semester is treated as stable. */
export function trendOf(slope: number | null): Trend {
  if (slope === null) return "n/a";
  if (slope > 0.02) return "up";
  if (slope < -0.02) return "down";
  return "stable";
}

/** Share (0-100) of the population with a value strictly below `value`, ties counted as half. */
export function percentileRank(value: number, population: number[]): number {
  if (population.length === 0) return 0;
  let below = 0;
  let equal = 0;
  for (const v of population) {
    if (v < value) below++;
    else if (v === value) equal++;
  }
  return Math.round(((below + equal / 2) / population.length) * 100);
}

export interface RiskInput {
  cumulativeGpa: number | null;
  lastDelta: number | null;
  lastOnTimeRate: number | null;
}

/** Simple, explainable early-warning flags shown to the advisor. */
export function riskFlags(input: RiskInput): string[] {
  const flags: string[] = [];
  if (input.cumulativeGpa !== null && input.cumulativeGpa < 2.0) flags.push("GPA below 2.00");
  if (input.lastDelta !== null && input.lastDelta <= -0.3) flags.push("GPA dropped ≥ 0.30");
  if (input.lastOnTimeRate !== null && input.lastOnTimeRate < 0.6) flags.push("On-time rate below 60%");
  return flags;
}
