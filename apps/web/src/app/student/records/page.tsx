import { requirePageUser } from "@/server/auth/guard";
import { getStudentProfile } from "@/server/services/profile";
import { RecordsBySemester } from "@/features/profiles/RecordsBySemester";

export default async function RecordsPage() {
  const user = await requirePageUser(["STUDENT"]);
  const profile = await getStudentProfile(user, user.studentCode ?? "");
  return (
    <>
      <h1 className="mb-6 text-2xl font-semibold">Academic records</h1>
      <RecordsBySemester profile={profile} />
    </>
  );
}
