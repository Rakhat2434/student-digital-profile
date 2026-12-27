import type { StudentProfileView } from "@/server/services/profile";
import { GpaChart } from "@/components/charts/GpaChart";
import { ProfileRadar } from "@/components/charts/ProfileRadar";
import { COMPONENT_LABEL, TREND_LABEL, gpa, pct, semesterLabel, signed } from "@/lib/format";

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="card p-4">
      <p className="label">{label}</p>
      <p className="mt-2 text-2xl font-semibold">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  );
}

const trendColor: Record<string, string> = { up: "text-good", down: "text-bad", stable: "text-ink", "n/a": "text-muted" };

export function ProfileOverview({ profile, showGroup = false }: { profile: StudentProfileView; showGroup?: boolean }) {
  const s = profile.student;
  const points = profile.semesters.map((x) => ({
    label: semesterLabel(x.semester, s.enrollmentYear),
    semesterGpa: x.semesterGpa,
    cumulativeGpa: x.cumulativeGpa,
    groupAvgGpa: x.groupAvgGpa,
  }));
  const achievementsConfirmed = profile.achievements.filter((a) => a.status === "confirmed").length;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 lg:grid-cols-[minmax(260px,1fr)_2fr]">
        <section className="rounded-xl bg-ink p-5 text-white" aria-label="Profile">
          <p className="text-xs font-semibold uppercase tracking-wide text-white/60">Digital profile</p>
          <h2 className="mt-1 text-xl font-semibold">{s.name}</h2>
          <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
            <div><dt className="text-white/60">Student ID</dt><dd className="font-medium">{s.studentCode}</dd></div>
            <div><dt className="text-white/60">Group</dt><dd className="font-medium">{s.group}</dd></div>
            <div className="col-span-2"><dt className="text-white/60">Programme</dt><dd className="font-medium">{s.programme}</dd></div>
            <div><dt className="text-white/60">Enrolled</dt><dd className="font-medium">{s.enrollmentYear}</dd></div>
            <div><dt className="text-white/60">Advisor</dt><dd className="font-medium">{s.advisor ?? "Not assigned"}</dd></div>
          </dl>
        </section>
        <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
          <Stat label="Cumulative GPA" value={gpa(profile.cumulativeGpa)} hint="Scale 0–4" />
          <Stat label="Earned credits" value={String(profile.earnedCredits)} hint={`${profile.gradedCredits} credits graded`} />
          <Stat label="On-time submissions" value={pct(profile.avgOnTime)} hint="LMS assignments, all semesters" />
          <Stat label="Confirmed achievements" value={String(achievementsConfirmed)} hint={`${profile.achievements.length} reported in total`} />
          <div className="card col-span-2 p-4 xl:col-span-4">
            <div className="flex flex-wrap items-center gap-x-8 gap-y-2 text-sm">
              <p><span className="text-muted">GPA trend: </span><span className={`font-semibold ${trendColor[profile.trend.direction]}`}>{TREND_LABEL[profile.trend.direction]}</span>
                {profile.trend.slope !== null && <span className="text-muted"> ({signed(profile.trend.slope)} per semester)</span>}</p>
              <p><span className="text-muted">Last change: </span><span className="font-semibold">{signed(profile.trend.lastDelta)}</span></p>
              {profile.risks.length > 0
                ? <p className="flex flex-wrap gap-2">{profile.risks.map((r) => <span key={r} className="badge bg-[#fdecea] text-bad">{r}</span>)}</p>
                : <p className="badge bg-[#e8f5ee] text-good">No early-warning flags</p>}
            </div>
          </div>
        </div>
      </div>

      <section className="card p-5" aria-labelledby="gpa-title">
        <h2 id="gpa-title" className="font-semibold">GPA by semester</h2>
        <p className="text-sm text-muted">Bars show each semester&apos;s GPA, the line shows cumulative GPA after that semester{showGroup ? ", the dashed line the group average" : ""}.</p>
        <div className="mt-2"><GpaChart points={points} showGroup={showGroup} /></div>
        <div className="table-wrap mt-2" role="region" aria-label="GPA table" tabIndex={0}>
          <table className="data">
            <thead><tr><th>Semester</th><th>Courses</th><th>Graded credits</th><th>Semester GPA</th><th>Cumulative GPA</th>{showGroup && <th>Group avg</th>}<th>On-time</th></tr></thead>
            <tbody>
              {profile.semesters.map((x) => (
                <tr key={x.semester}>
                  <td>{semesterLabel(x.semester, s.enrollmentYear)}</td>
                  <td>{x.courses}</td>
                  <td>{x.gradedCredits}</td>
                  <td className="font-medium">{gpa(x.semesterGpa)}</td>
                  <td className="font-medium">{gpa(x.cumulativeGpa)}</td>
                  {showGroup && <td>{gpa(x.groupAvgGpa)}</td>}
                  <td>{pct(x.onTimeRate)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 rounded-lg bg-canvas p-3 text-xs text-muted">
          GPA = Σ(grade points × credits) / Σ credits over graded courses, rounded half-up to two decimals; cumulative GPA is recalculated from all records, not averaged.
          Calculated with <strong>{profile.policy.name} v{profile.policy.version}</strong> at {new Date(profile.calculatedAt).toLocaleString("en-GB")}.
        </p>
      </section>

      <section className="card grid gap-6 p-5 lg:grid-cols-[3fr_2fr]" aria-labelledby="radar-title">
        <div>
          <h2 id="radar-title" className="font-semibold">Profile components</h2>
          <p className="text-sm text-muted">Each axis is the student&apos;s percentile within the cohort (0–100): higher than that share of students.</p>
          <ProfileRadar points={profile.radar.map((r) => ({ label: COMPONENT_LABEL[r.axis], percentile: r.percentile, groupPercentile: r.groupPercentile }))} />
        </div>
        <div className="table-wrap self-center">
          <table className="data">
            <thead><tr><th>Component</th><th>Indicator</th><th>Percentile</th><th>Group</th></tr></thead>
            <tbody>
              {profile.radar.map((r) => (
                <tr key={r.axis}>
                  <td>{COMPONENT_LABEL[r.axis]}</td>
                  <td>{r.axis === "academic" ? `GPA ${gpa(r.value)}` : r.axis === "behavioral" ? `On-time ${pct(r.value)}` : `Index ${r.value}`}</td>
                  <td className="font-medium">{r.percentile}</td>
                  <td>{r.groupPercentile}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-3 text-xs text-muted">Component index = confirmed achievements weighted by level (university 1, city 1.5, national 2, international 3). Draft weights, pending supervisor approval.</p>
        </div>
      </section>
    </div>
  );
}
