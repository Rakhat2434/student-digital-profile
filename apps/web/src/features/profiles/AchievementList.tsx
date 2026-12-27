import type { StudentProfileView } from "@/server/services/profile";
import { COMPONENT_LABEL } from "@/lib/format";

const STATUS: Record<string, string> = { confirmed: "bg-[#e8f5ee] text-good", pending: "bg-[#fff4e0] text-warn", rejected: "bg-[#fdecea] text-bad" };

export function AchievementList({ items }: { items: StudentProfileView["achievements"] }) {
  if (items.length === 0) return <p className="card p-6 text-sm text-muted">No achievements reported yet.</p>;
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {items.map((a) => (
        <article key={a.id} className="card p-4">
          <div className="flex items-start justify-between gap-2">
            <p className="label">{COMPONENT_LABEL[a.component]} · {a.type}</p>
            <span className={`badge ${STATUS[a.status]}`}>{a.status}</span>
          </div>
          <h3 className="mt-2 font-medium">{a.title}</h3>
          <p className="mt-1 text-sm text-muted">{a.date} · level: {a.level} · semester {a.semester}</p>
        </article>
      ))}
    </div>
  );
}
