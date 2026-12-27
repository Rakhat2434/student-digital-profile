import { requirePageUser } from "@/server/auth/guard";
import { listImportBatches } from "@/server/services/imports";
import { ImportWizard } from "@/features/administration/ImportWizard";

export default async function ImportsPage() {
  const user = await requirePageUser(["ADMIN"]);
  const batches = await listImportBatches(user);
  return (
    <>
      <h1 className="text-2xl font-semibold">Data import</h1>
      <p className="mb-6 mt-1 text-sm text-muted">Upload a grades export (CSV or Excel). The system validates and cleans it, shows what would change, and saves only after you confirm.</p>
      <ImportWizard history={batches.map((b) => ({ ...b, createdAt: b.createdAt.toISOString(), uploadedBy: b.uploadedBy.name }))} />
    </>
  );
}
