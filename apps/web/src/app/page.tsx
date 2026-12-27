import { redirect } from "next/navigation";
import { getCurrentUser } from "@/server/auth/guard";
import { homePathFor } from "@/server/domain/policies";

export const dynamic = "force-dynamic";

export default async function Home() {
  const user = await getCurrentUser();
  redirect(user ? homePathFor(user.role) : "/login");
}
