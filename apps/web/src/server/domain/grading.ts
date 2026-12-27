/**
 * Synthetic test grading policy (letter scale of the Kazakhstan credit system).
 * It is NOT an official university policy (decision D-04). Points are stored in
 * hundredths so that every calculation uses integer arithmetic.
 */
export interface GradeBand {
  minPct: number;
  letter: string;
  pointsX100: number;
}

export interface GradingPolicy {
  name: string;
  version: number;
  passingPointsX100: number;
  bands: readonly GradeBand[];
}

export const LETTER_SCALE_V1: GradingPolicy = {
  name: "Letter scale (test)",
  version: 1,
  passingPointsX100: 100,
  bands: [
    { minPct: 95, letter: "A", pointsX100: 400 },
    { minPct: 90, letter: "A-", pointsX100: 367 },
    { minPct: 85, letter: "B+", pointsX100: 333 },
    { minPct: 80, letter: "B", pointsX100: 300 },
    { minPct: 75, letter: "B-", pointsX100: 267 },
    { minPct: 70, letter: "C+", pointsX100: 233 },
    { minPct: 65, letter: "C", pointsX100: 200 },
    { minPct: 60, letter: "C-", pointsX100: 167 },
    { minPct: 55, letter: "D+", pointsX100: 133 },
    { minPct: 50, letter: "D", pointsX100: 100 },
    { minPct: 0, letter: "F", pointsX100: 0 },
  ],
};

export function bandForScore(scorePct: number, policy: GradingPolicy = LETTER_SCALE_V1): GradeBand {
  for (const band of policy.bands) {
    if (scorePct >= band.minPct) return band;
  }
  return policy.bands[policy.bands.length - 1];
}

export function pointsForLetter(letter: string, policy: GradingPolicy = LETTER_SCALE_V1): number | null {
  return policy.bands.find((b) => b.letter === letter)?.pointsX100 ?? null;
}
