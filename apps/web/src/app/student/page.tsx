import { requirePageUser } from "@/server/auth/guard";
import { getStudentProfile } from "@/server/services/profile";
import { ProfileOverview } from "@/features/profiles/ProfileOverview";

export default async function StudentOverview() {
  const user = await requirePageUser(["STUDENT"]);
  const profile = await getStudentProfile(user, user.studentCode ?? "");
  return (
    <>
      <h1 className="mb-6 text-2xl font-semibold">Overview</h1>
      <ProfileOverview profile={profile} />
    </>
  );
}
