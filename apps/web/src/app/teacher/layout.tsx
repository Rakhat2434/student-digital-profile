import { AppShell } from "@/components/layout/AppShell";
import { requirePageUser } from "@/server/auth/guard";

export const dynamic = "force-dynamic";

export default async function TeacherLayout({ children }: { children: React.ReactNode }) {
  const user = await requirePageUser(["TEACHER"]);
  return <AppShell user={user}>{children}</AppShell>;
}
