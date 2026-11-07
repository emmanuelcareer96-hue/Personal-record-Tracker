import { ListTodo } from "lucide-react";
import { RecordsTable } from "@/components/records/records-table";

export default function RecordsPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border pb-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <ListTodo className="h-5 w-5 text-muted-foreground" />
            All Records
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Filter, search, and manage all historical records across every category.
          </p>
        </div>
      </div>

      <RecordsTable />
    </div>
  );
}
