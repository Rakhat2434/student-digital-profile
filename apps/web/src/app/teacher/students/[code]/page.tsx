import Link from "next/link";
import { notFound } from "next/navigation";
import { HttpError, requirePageUser } from "@/server/auth/guard";
import { getStudentProfile } from "@/server/services/profile";
import { ProfileOverview } from "@/features/profiles/ProfileOverview";
import { RecordsBySemester } from "@/features/profiles/RecordsBySemester";
import { AchievementList } from "@/features/profiles/AchievementList";

export default async function StudentForAdvisor({ params, searchParams }: { params: Promise<{ code: string }>; searchParams: Promise<{ group?: string }> }) {
  const user = await requirePageUser(["TEACHER"]);
  const { code } = await params;
  const { group } = await searchParams;
  const profile = await getStudentProfile(user, code.toUpperCase()).catch((e) => {
    if (e instanceof HttpError && e.status === 404) notFound();
    throw e;
  });
  return (
    <div className="space-y-8">
      <div>
        <Link href={group ? `/teacher?group=${encodeURIComponent(group)}` : "/teacher"} className="text-sm text-accent hover:underline">← My students</Link>
        <h1 className="mt-2 text-2xl font-semibold">{profile.student.name}</h1>
      </div>
      <ProfileOverview profile={profile} showGroup />
      <section><h2 className="mb-3 text-lg font-semibold">Academic records</h2><RecordsBySemester profile={profile} /></section>
      <section><h2 className="mb-3 text-lg font-semibold">Achievements</h2><AchievementList items={profile.achievements} /></section>
    </div>
  );
}
