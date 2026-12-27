import type { StudentProfileView } from "@/server/services/profile";
import { gpa, semesterLabel } from "@/lib/format";

export function RecordsBySemester({ profile }: { profile: StudentProfileView }) {
  const bySemester = new Map<number, StudentProfileView["records"]>();
  for (const r of profile.records) {
    if (!bySemester.has(r.semester)) bySemester.set(r.semester, []);
    bySemester.get(r.semester)!.push(r);
  }
  if (bySemester.size === 0) return <p className="card p-6 text-sm text-muted">No academic records yet. They appear after the administrator imports grades.</p>;
  return (
    <div className="space-y-6">
      {[...bySemester].map(([semester, rows]) => {
        const sem = profile.semesters.find((s) => s.semester === semester);
        const weighted = rows.reduce((sum, r) => sum + r.points * r.credits, 0);
        const credits = rows.reduce((sum, r) => sum + r.credits, 0);
        return (
          <section key={semester} className="card p-5" aria-labelledby={`sem-${semester}`}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 id={`sem-${semester}`} className="font-semibold">{semesterLabel(semester, profile.student.enrollmentYear)} <span className="text-sm font-normal text-muted">· semester {semester} · {rows[0].academicYear}</span></h2>
              <p className="text-sm">Semester GPA <strong>{gpa(sem?.semesterGpa)}</strong></p>
            </div>
            <div className="table-wrap mt-3" role="region" aria-label={`Courses of semester ${semester}`} tabIndex={0}>
              <table className="data">
                <thead><tr><th>Code</th><th>Course</th><th>Credits</th><th>Score</th><th>Grade</th><th>Points</th><th>Points × credits</th></tr></thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.courseCode}>
                      <td className="font-mono text-xs">{r.courseCode}</td><td>{r.courseName}</td><td>{r.credits}</td>
                      <td>{r.scorePct.toFixed(1)}%</td><td className="font-medium">{r.letter}</td><td>{r.points.toFixed(2)}</td><td>{(r.points * r.credits).toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-2 text-xs text-muted">{weighted.toFixed(2)} / {credits} credits = {gpa(sem?.semesterGpa)}</p>
          </section>
        );
      })}
    </div>
  );
}
