import { requirePageUser } from "@/server/auth/guard";
import { getStudentProfile } from "@/server/services/profile";
import { AchievementList } from "@/features/profiles/AchievementList";

export default async function AchievementsPage() {
  const user = await requirePageUser(["STUDENT"]);
  const profile = await getStudentProfile(user, user.studentCode ?? "");
  return (
    <>
      <h1 className="text-2xl font-semibold">Achievements</h1>
      <p className="mb-6 mt-1 text-sm text-muted">Only achievements confirmed by an advisor count towards the research, professional and social components.</p>
      <AchievementList items={profile.achievements} />
    </>
  );
}
