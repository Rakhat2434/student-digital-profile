"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

interface Issue { row: number; field: string; code: string; message: string; action: "fixed" | "rejected" | "removed" }
interface Preview {
  filename: string;
  summary: { totalRows: number; imported: number; accepted: number; fixed: number; rejected: number; duplicatesRemoved: number };
  issues: Issue[];
  issuesByCode: Record<string, number>;
  rows: { studentCode: string; courseCode: string; semester: number; scorePct: number; letter: string; credits: number; sourceRow: number }[];
  plan: { created: number; updated: number; unchanged: number };
}
interface Batch { id: string; filename: string; createdAt: string; totalRows: number; accepted: number; fixed: number; rejected: number; duplicatesRemoved: number; created: number; updated: number; unchanged: number; uploadedBy: string }

const ACTION_STYLE = { fixed: "bg-[#fff4e0] text-warn", rejected: "bg-[#fdecea] text-bad", removed: "bg-canvas text-muted" };

export function ImportWizard({ history }: { history: Batch[] }) {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [filter, setFilter] = useState<"all" | Issue["action"]>("all");

  async function send(kind: "preview" | "commit") {
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch(`/api/imports/grades/${kind}`, { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Request failed");
      if (kind === "preview") setPreview(data);
      else {
        setDone(`Saved: ${data.plan.created} new, ${data.plan.updated} updated, ${data.plan.unchanged} unchanged. Profiles are recalculated on the next view.`);
        setPreview(null);
        setFile(null);
        router.refresh();
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const issues = preview?.issues.filter((i) => filter === "all" || i.action === filter) ?? [];

  return (
    <div className="space-y-6">
      <section className="card p-5" aria-labelledby="step1">
        <h2 id="step1" className="font-semibold">1. Choose a file</h2>
        <p className="mt-1 text-sm text-muted">
          Columns: <code>student_id, course_code, semester, score_pct</code> (required), <code>academic_year, letter, gpa_points, credits</code> (optional).{" "}
          <a className="text-accent underline" href="/demo/grades_semester6_raw.csv" download>Download the demo file</a> (semester 6, with typical errors).
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <input type="file" accept=".csv,.xlsx" aria-label="Grades file"
            onChange={(e) => { setFile(e.target.files?.[0] ?? null); setPreview(null); setDone(null); setError(null); }}
            className="text-sm file:mr-3 file:rounded-lg file:border file:border-line file:bg-white file:px-3 file:py-2" />
          <button className="btn-primary" disabled={!file || busy} onClick={() => send("preview")}>{busy && !preview ? "Checking…" : "Check file"}</button>
        </div>
        {error && <p role="alert" className="mt-3 text-sm text-bad">{error}</p>}
        {done && <p role="status" className="mt-3 rounded-lg bg-[#e8f5ee] p-3 text-sm text-good">{done}</p>}
      </section>

      {preview && (
        <section className="card space-y-5 p-5" aria-labelledby="step2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="step2" className="font-semibold">2. Review the cleaning report · {preview.filename}</h2>
            <div className="flex gap-2">
              <button className="btn-ghost" onClick={() => setPreview(null)} disabled={busy}>Cancel</button>
              <button className="btn-primary" onClick={() => send("commit")} disabled={busy || preview.summary.imported === 0}>
                {busy ? "Saving…" : `Import ${preview.summary.imported} rows`}
              </button>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-6">
            {[
              ["Rows in file", preview.summary.totalRows, ""],
              ["Accepted as is", preview.summary.accepted, "text-good"],
              ["Fixed", preview.summary.fixed, "text-warn"],
              ["Duplicates removed", preview.summary.duplicatesRemoved, "text-muted"],
              ["Rejected", preview.summary.rejected, "text-bad"],
              ["Will be imported", preview.summary.imported, "text-accent"],
            ].map(([l, v, c]) => (
              <div key={l as string} className="rounded-lg border border-line p-3">
                <p className="text-xs text-muted">{l}</p><p className={`mt-1 text-xl font-semibold ${c}`}>{v}</p>
              </div>
            ))}
          </div>
          <p className="text-sm">Effect on the database: <strong>{preview.plan.created}</strong> new results, <strong>{preview.plan.updated}</strong> updated, <strong>{preview.plan.unchanged}</strong> already up to date.</p>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="mr-2 text-sm font-semibold">Issues ({preview.issues.length})</h3>
              {(["all", "fixed", "rejected", "removed"] as const).map((f) => (
                <button key={f} className={`badge border ${filter === f ? "border-accent bg-accent-soft text-accent" : "border-line"}`} onClick={() => setFilter(f)}>{f}</button>
              ))}
              <span className="text-xs text-muted">
                {Object.entries(preview.issuesByCode).map(([k, v]) => `${k}: ${v}`).join(" · ")}
              </span>
            </div>
            <div className="table-wrap mt-2 max-h-80 overflow-y-auto" role="region" aria-label="Issues" tabIndex={0}>
              <table className="data">
                <thead><tr><th>Line</th><th>Field</th><th>Action</th><th>Rule</th><th>Explanation</th></tr></thead>
                <tbody>
                  {issues.map((i, n) => (
                    <tr key={n}><td>{i.row}</td><td className="font-mono text-xs">{i.field}</td><td><span className={`badge ${ACTION_STYLE[i.action]}`}>{i.action}</span></td><td className="font-mono text-xs">{i.code}</td><td>{i.message}</td></tr>
                  ))}
                </tbody>
              </table>
              {issues.length === 0 && <p className="p-3 text-sm text-muted">No issues of this type.</p>}
            </div>
          </div>
          <details>
            <summary className="cursor-pointer text-sm font-semibold">Cleaned rows ({preview.rows.length})</summary>
            <div className="table-wrap mt-2 max-h-80 overflow-y-auto">
              <table className="data">
                <thead><tr><th>Line</th><th>Student</th><th>Course</th><th>Sem.</th><th>Score</th><th>Grade</th><th>Credits</th></tr></thead>
                <tbody>{preview.rows.map((r) => <tr key={r.sourceRow}><td>{r.sourceRow}</td><td>{r.studentCode}</td><td>{r.courseCode}</td><td>{r.semester}</td><td>{r.scorePct}</td><td>{r.letter}</td><td>{r.credits}</td></tr>)}</tbody>
              </table>
            </div>
          </details>
        </section>
      )}

      <section className="card p-5" aria-labelledby="hist">
        <h2 id="hist" className="font-semibold">Import log</h2>
        {history.length === 0 ? <p className="mt-2 text-sm text-muted">No imports yet.</p> : (
          <div className="table-wrap mt-3">
            <table className="data">
              <thead><tr><th>When</th><th>File</th><th>By</th><th>Rows</th><th>Fixed</th><th>Rejected</th><th>Duplicates</th><th>New</th><th>Updated</th><th>Unchanged</th></tr></thead>
              <tbody>{history.map((b) => (
                <tr key={b.id}><td>{new Date(b.createdAt).toLocaleString("en-GB")}</td><td>{b.filename}</td><td>{b.uploadedBy}</td><td>{b.totalRows}</td><td>{b.fixed}</td><td>{b.rejected}</td><td>{b.duplicatesRemoved}</td><td>{b.created}</td><td>{b.updated}</td><td>{b.unchanged}</td></tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
