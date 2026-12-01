import { describe, it, expect } from "vitest";
import fs from "fs";
import path from "path";

function walkFiles(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  let files: string[] = [];
  for (const e of entries) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) {
      files = files.concat(walkFiles(full));
    } else if (/\.(ts|tsx|mjs|sql)$/.test(e.name)) {
      files.push(full);
    }
  }
  return files;
}

describe("Goals Command Center Security & Hardening Audit (Milestone 10)", () => {
  const root = process.cwd();

  it("contains zero hardcoded credentials, tokens, or connection strings across Goals source and scripts", () => {
    const targets = [
      ...walkFiles(path.join(root, "src/lib/goals")),
      ...walkFiles(path.join(root, "src/components/goals")),
      ...walkFiles(path.join(root, "src/app/(dashboard)/goals")),
      ...walkFiles(path.join(root, "src/app/api/goals")),
      ...walkFiles(path.join(root, "scripts")),
    ];

    expect(targets.length).toBeGreaterThan(20);

    const forbiddenPatterns = [
      /postgres:\/\/[^$\s'"]+:[^$\s'"]+@/,
      /sk_live_[A-Za-z0-9]{10,}/,
      /re_[A-Za-z0-9_]{20,}/,
      /eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9\.[A-Za-z0-9_-]{20,}/,
    ];

    for (const file of targets) {
      const content = fs.readFileSync(file, "utf-8");
      for (const pattern of forbiddenPatterns) {
        expect(
          pattern.test(content),
          `Potential secret detected in ${path.relative(root, file)}`
        ).toBe(false);
      }
    }
  });

  it("enforces server-side auth & entitlement checks on every /api/goals/* and /api/cron/goals-* endpoint", () => {
    const apiRoutes = walkFiles(path.join(root, "src/app/api/goals"));
    expect(apiRoutes.length).toBeGreaterThanOrEqual(8);

    for (const routeFile of apiRoutes) {
      const content = fs.readFileSync(routeFile, "utf-8");
      const hasAuthCheck =
        content.includes("supabase.auth.getUser()") ||
        content.includes("requireGoalsEntitlement");
      const hasEntitlementCheck =
        content.includes("checkUserEntitlement") ||
        content.includes("requireGoalsEntitlement");

      expect(
        hasAuthCheck,
        `Missing auth check in ${path.relative(root, routeFile)}`
      ).toBe(true);
      expect(
        hasEntitlementCheck,
        `Missing entitlement check in ${path.relative(root, routeFile)}`
      ).toBe(true);
    }

    const cronDir = path.join(root, "src/app/api/cron");
    const cronFiles = walkFiles(cronDir).filter((f) => f.includes("goals-"));
    expect(cronFiles.length).toBe(3); // goals-eod, goals-dispatcher, goals-escalation

    for (const cronFile of cronFiles) {
      const content = fs.readFileSync(cronFile, "utf-8");
      expect(
        content.includes("verifyCronAuthorization"),
        `Missing verifyCronAuthorization in ${path.relative(root, cronFile)}`
      ).toBe(true);
    }
  });

  it("enables ROW LEVEL SECURITY on every table created in Goals Command Center migrations", () => {
    const migrations = walkFiles(path.join(root, "supabase/migrations")).filter(
      (f) => path.basename(f).startsWith("20261122")
    );

    expect(migrations.length).toBe(8);

    for (const mig of migrations) {
      const sql = fs.readFileSync(mig, "utf-8");
      const tableMatches = Array.from(
        sql.matchAll(/CREATE TABLE IF NOT EXISTS public\.([a-zA-Z0-9_]+)/g)
      ).map((m) => m[1]);

      for (const tbl of tableMatches) {
        const hasRlsInMig =
          sql.includes(`ALTER TABLE public.${tbl} ENABLE ROW LEVEL SECURITY`) ||
          sql.includes(`ENABLE ROW LEVEL SECURITY`);
        expect(
          hasRlsInMig,
          `Missing ENABLE ROW LEVEL SECURITY for ${tbl} in ${path.basename(mig)}`
        ).toBe(true);
      }
    }
  });
});
