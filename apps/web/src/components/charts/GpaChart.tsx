"use client";

import { useMemo } from "react";
import { EChart } from "./EChart";

export interface GpaPoint {
  label: string;
  semesterGpa: number | null;
  cumulativeGpa: number | null;
  groupAvgGpa?: number | null;
}

const ACCENT = "#0f5f73";

export function GpaChart({ points, showGroup = false }: { points: GpaPoint[]; showGroup?: boolean }) {
  const option = useMemo(() => {
    const series: object[] = [
      {
        name: "Semester GPA", type: "bar", barMaxWidth: 36,
        itemStyle: { color: "#9cc7d3", borderRadius: [4, 4, 0, 0] },
        label: { show: true, position: "insideBottom", distance: 8, formatter: (p: { value: number | null }) => (p.value == null ? "" : p.value.toFixed(2)), color: "#0f1f2e", fontSize: 11 },
        data: points.map((p) => p.semesterGpa),
      },
      {
        name: "Cumulative GPA", type: "line", symbol: "circle", symbolSize: 7, connectNulls: false,
        lineStyle: { color: ACCENT, width: 2.5 }, itemStyle: { color: ACCENT },
        data: points.map((p) => p.cumulativeGpa),
      },
    ];
    if (showGroup) {
      series.push({
        name: "Group average", type: "line", symbol: "none", lineStyle: { color: "#a15c00", type: "dashed", width: 2 },
        itemStyle: { color: "#a15c00" }, data: points.map((p) => p.groupAvgGpa ?? null),
      });
    }
    return {
      grid: { left: 36, right: 16, top: 44, bottom: 28 },
      legend: { top: 0, left: 0, textStyle: { color: "#5b6b7a" } },
      tooltip: { trigger: "axis", valueFormatter: (v: number | null) => (v == null ? "Not available" : v.toFixed(2)) },
      xAxis: { type: "category", data: points.map((p) => p.label), axisTick: { show: false }, axisLine: { lineStyle: { color: "#e3e8ee" } }, axisLabel: { color: "#5b6b7a" } },
      yAxis: { type: "value", min: 0, max: 4, interval: 1, splitLine: { lineStyle: { color: "#eef2f5" } }, axisLabel: { color: "#5b6b7a" } },
      series,
    };
  }, [points, showGroup]);

  return <EChart option={option} height={300} label="GPA by semester: bars show semester GPA, the line shows cumulative GPA. The same values are listed in the table below." />;
}
