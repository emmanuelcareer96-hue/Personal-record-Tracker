import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { CsvExportCard } from "@/components/export/csv-export-card";
import { CsvImportCard } from "@/components/export/csv-import-card";

export default async function ExportPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold tracking-tight text-foreground">
          Data Export & Import
        </h2>
        <p className="text-xs text-muted-foreground mt-0.5">
          Export your entire tracking history to RFC 4180 CSV, or import past records from spreadsheets and external tools.
        </p>
      </div>

      <CsvExportCard />

      <CsvImportCard />
    </div>
  );
}
