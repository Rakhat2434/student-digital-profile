import Link from "next/link";
import type { CurrentUser } from "@/server/auth/guard";
import { NavLinks } from "./NavLinks";

const NAV: Record<string, { href: string; label: string }[]> = {
  STUDENT: [
    { href: "/student", label: "Overview" },
    { href: "/student/records", label: "Academic records" },
    { href: "/student/achievements", label: "Achievements" },
  ],
  TEACHER: [{ href: "/teacher", label: "My students" }],
  ADMIN: [{ href: "/admin/imports", label: "Data import" }],
};

const WORKSPACE: Record<string, string> = { STUDENT: "Student workspace", TEACHER: "Advisor workspace", ADMIN: "Administrator workspace" };

export function AppShell({ user, children }: { user: CurrentUser; children: React.ReactNode }) {
  return (
    <div className="min-h-screen md:grid md:grid-cols-[240px_1fr]">
      <aside className="flex flex-col border-b border-line bg-white md:min-h-screen md:border-r md:border-b-0">
        <div className="flex items-center justify-between gap-4 p-5 md:block">
          <Link href="/" className="block">
            <p className="font-semibold">Digital Profile</p>
            <p className="text-xs text-muted">{WORKSPACE[user.role]}</p>
          </Link>
        </div>
        <NavLinks items={NAV[user.role]} />
        <div className="mt-auto hidden border-t border-line p-5 md:block">
          <p className="text-sm font-medium">{user.name}</p>
          <p className="text-xs text-muted">{user.email}</p>
          <form action="/api/auth/logout" method="post" className="mt-3">
            <button className="btn-ghost w-full" type="submit">Sign out</button>
          </form>
        </div>
      </aside>
      <main className="min-w-0 p-5 md:p-8">
        <div className="mb-4 flex justify-end md:hidden">
          <form action="/api/auth/logout" method="post"><button className="btn-ghost" type="submit">Sign out</button></form>
        </div>
        {children}
        <p className="mt-10 text-xs text-muted">All data in this demonstration is synthetic. Grading scale: Letter scale (test) v1, not an official university policy.</p>
      </main>
    </div>
  );
}
