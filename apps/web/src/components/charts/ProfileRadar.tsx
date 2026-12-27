"use client";

import { useMemo } from "react";
import { EChart } from "./EChart";

export interface RadarPoint {
  label: string;
  percentile: number;
  groupPercentile: number;
}

export function ProfileRadar({ points }: { points: RadarPoint[] }) {
  const option = useMemo(
    () => ({
      legend: { bottom: 0, textStyle: { color: "#5b6b7a" } },
      tooltip: {},
      radar: {
        radius: "58%",
        indicator: points.map((p) => ({ name: p.label, max: 100 })),
        axisName: { color: "#0f1f2e", fontSize: 12 },
        splitLine: { lineStyle: { color: "#e3e8ee" } },
        splitArea: { areaStyle: { color: ["#ffffff", "#f8fafb"] } },
      },
      series: [
        {
          type: "radar",
          data: [
            { name: "Student", value: points.map((p) => p.percentile), lineStyle: { color: "#0f5f73", width: 2 }, itemStyle: { color: "#0f5f73" }, areaStyle: { color: "rgba(15,95,115,0.18)" } },
            { name: "Group average", value: points.map((p) => p.groupPercentile), lineStyle: { color: "#a15c00", type: "dashed" }, itemStyle: { color: "#a15c00" } },
          ],
        },
      ],
    }),
    [points],
  );
  return <EChart option={option} height={300} label="Profile components as percentiles within the cohort, compared with the group average. Values are listed next to the chart." />;
}
