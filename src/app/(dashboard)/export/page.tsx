import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { CsvExportCard } from "@/components/export/csv-export-card";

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
          Data Export
        </h2>
        <p className="text-xs text-muted-foreground mt-0.5">
          Export your entire tracking history or select specific date intervals.
        </p>
      </div>

      <CsvExportCard />
    </div>
  );
}
