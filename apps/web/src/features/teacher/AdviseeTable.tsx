"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { AdviseeRow } from "@/server/services/advisees";
import { TREND_LABEL, gpa, pct, signed } from "@/lib/format";

type SortKey = "studentCode" | "cumulativeGpa" | "lastDelta" | "avgOnTime";

export function AdviseeTable({ rows, initialGroup = "" }: { rows: AdviseeRow[]; initialGroup?: string }) {
  const groups = useMemo(() => [...new Set(rows.map((r) => r.group))].sort(), [rows]);
  const [group, setGroup] = useState(initialGroup);
  const [onlyRisk, setOnlyRisk] = useState(false);
  const [sort, setSort] = useState<SortKey>("studentCode");

  const visible = useMemo(() => {
    const list = rows.filter((r) => (!group || r.group === group) && (!onlyRisk || r.risks.length > 0));
    return [...list].sort((a, b) => {
      if (sort === "studentCode") return a.studentCode.localeCompare(b.studentCode);
      return ((a[sort] as number | null) ?? -9) - ((b[sort] as number | null) ?? -9);
    });
  }, [rows, group, onlyRisk, sort]);

  const atRisk = rows.filter((r) => r.risks.length > 0).length;
  const avg = rows.length ? rows.reduce((s, r) => s + (r.cumulativeGpa ?? 0), 0) / rows.length : null;

  if (rows.length === 0) return <p className="card p-6 text-sm text-muted">No students are assigned to you yet.</p>;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-4">
        <div className="card p-4"><p className="label">Students</p><p className="mt-2 text-2xl font-semibold">{rows.length}</p></div>
        <div className="card p-4"><p className="label">Average GPA</p><p className="mt-2 text-2xl font-semibold">{gpa(avg === null ? null : Math.round(avg * 100) / 100)}</p></div>
        <div className="card p-4"><p className="label">With warnings</p><p className={`mt-2 text-2xl font-semibold ${atRisk ? "text-bad" : ""}`}>{atRisk}</p></div>
      </div>
      <div className="card flex flex-wrap items-end gap-4 p-4">
        <label className="text-sm">
          <span className="mb-1 block font-medium">Group</span>
          <select value={group} onChange={(e) => setGroup(e.target.value)} className="rounded-lg border border-line bg-white px-3 py-2">
            <option value="">All groups</option>
            {groups.map((g) => <option key={g}>{g}</option>)}
          </select>
        </label>
        <label className="text-sm">
          <span className="mb-1 block font-medium">Sort by</span>
          <select value={sort} onChange={(e) => setSort(e.target.value as SortKey)} className="rounded-lg border border-line bg-white px-3 py-2">
            <option value="studentCode">Student ID</option>
            <option value="cumulativeGpa">Cumulative GPA (low first)</option>
            <option value="lastDelta">Last change (largest drop first)</option>
            <option value="avgOnTime">On-time rate (low first)</option>
          </select>
        </label>
        <label className="flex items-center gap-2 pb-2 text-sm">
          <input type="checkbox" checked={onlyRisk} onChange={(e) => setOnlyRisk(e.target.checked)} /> Only students with warnings
        </label>
      </div>
      <div className="card table-wrap" role="region" aria-label="Assigned students" tabIndex={0}>
        <table className="data">
          <thead><tr><th>Student</th><th>ID</th><th>Group</th><th>Cum. GPA</th><th>Last sem.</th><th>Change</th><th>Trend</th><th>On-time</th><th>Warnings</th></tr></thead>
          <tbody>
            {visible.map((r) => (
              <tr key={r.studentCode}>
                <td><Link className="font-medium text-accent hover:underline" href={`/teacher/students/${r.studentCode}?group=${encodeURIComponent(group)}`}>{r.name}</Link></td>
                <td className="font-mono text-xs">{r.studentCode}</td>
                <td>{r.group}</td>
                <td className="font-medium">{gpa(r.cumulativeGpa)}</td>
                <td>{gpa(r.lastSemesterGpa)}</td>
                <td className={r.lastDelta !== null && r.lastDelta < 0 ? "text-bad" : ""}>{signed(r.lastDelta)}</td>
                <td>{TREND_LABEL[r.trend]}</td>
                <td>{pct(r.avgOnTime)}</td>
                <td>{r.risks.length ? r.risks.map((x) => <span key={x} className="badge mr-1 bg-[#fdecea] text-bad">{x}</span>) : <span className="text-muted">—</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {visible.length === 0 && <p className="p-4 text-sm text-muted">No students match the filters.</p>}
      </div>
    </div>
  );
}
