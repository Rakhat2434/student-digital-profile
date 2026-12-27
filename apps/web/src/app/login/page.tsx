import { redirect } from "next/navigation";
import { getCurrentUser } from "@/server/auth/guard";
import { homePathFor } from "@/server/domain/policies";
import { LoginForm } from "@/features/auth/LoginForm";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) redirect(homePathFor(user.role));
  return (
    <main className="grid min-h-screen place-items-center p-6">
      <div className="card w-full max-w-md p-8">
        <p className="label">Student Digital Profile</p>
        <h1 className="mt-1 text-2xl font-semibold">Sign in</h1>
        <p className="mt-1 text-sm text-muted">Academic, research, professional, social and behavioural data in one profile.</p>
        <div className="mt-6"><LoginForm /></div>
      </div>
    </main>
  );
}
