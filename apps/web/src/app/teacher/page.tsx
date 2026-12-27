import { requirePageUser } from "@/server/auth/guard";
import { listAdvisees } from "@/server/services/advisees";
import { AdviseeTable } from "@/features/teacher/AdviseeTable";

export default async function TeacherHome({ searchParams }: { searchParams: Promise<{ group?: string }> }) {
  const { group } = await searchParams;
  const user = await requirePageUser(["TEACHER"]);
  const rows = await listAdvisees(user);
  return (
    <>
      <h1 className="text-2xl font-semibold">My students</h1>
      <p className="mb-6 mt-1 text-sm text-muted">Only students assigned to you as advisor are listed. Open a student to see the full profile and the comparison with the group.</p>
      <AdviseeTable rows={rows} initialGroup={group ?? ""} />
    </>
  );
}
