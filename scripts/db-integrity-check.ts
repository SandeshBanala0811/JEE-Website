// Read-only integrity audit for the ApexJEE Supabase Postgres database.
// Verifies: row counts, orphan rows (the thing error 23503 guards), FK constraints,
// and who is connected. Writes nothing to the DB.
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const DELETE_RULE: Record<string, string> = {
  c: "CASCADE",
  a: "NO ACTION",
  r: "RESTRICT",
  n: "SET NULL",
  d: "SET DEFAULT",
};

async function main() {
  console.log("=== 1. Row counts ===");
  const tables = [
    "User", "Formula", "FormulaUserState", "Collection", "CollectionItem",
    "MockTest", "RevisionChapter", "RevisionLog", "PracticeEntry", "Mistake", "Goal",
  ];
  for (const t of tables) {
    const r = await prisma.$queryRawUnsafe<{ c: number }[]>(
      `SELECT COUNT(*)::int AS c FROM "${t}"`
    );
    console.log(`  ${t.padEnd(18)} ${r[0].c}`);
  }

  console.log("\n=== 2. Orphan-row checks (all must be 0) ===");
  const fkChecks: Array<[string, string]> = [
    ["FormulaUserState.userId -> User", `SELECT COUNT(*)::int c FROM "FormulaUserState" t LEFT JOIN "User" p ON t."userId"=p."id" WHERE p."id" IS NULL`],
    ["FormulaUserState.formulaId -> Formula", `SELECT COUNT(*)::int c FROM "FormulaUserState" t LEFT JOIN "Formula" p ON t."formulaId"=p."id" WHERE p."id" IS NULL`],
    ["Collection.userId -> User", `SELECT COUNT(*)::int c FROM "Collection" t LEFT JOIN "User" p ON t."userId"=p."id" WHERE p."id" IS NULL`],
    ["CollectionItem.collectionId -> Collection", `SELECT COUNT(*)::int c FROM "CollectionItem" t LEFT JOIN "Collection" p ON t."collectionId"=p."id" WHERE p."id" IS NULL`],
    ["CollectionItem.formulaId -> Formula", `SELECT COUNT(*)::int c FROM "CollectionItem" t LEFT JOIN "Formula" p ON t."formulaId"=p."id" WHERE p."id" IS NULL`],
    ["MockTest.userId -> User", `SELECT COUNT(*)::int c FROM "MockTest" t LEFT JOIN "User" p ON t."userId"=p."id" WHERE p."id" IS NULL`],
    ["RevisionChapter.userId -> User", `SELECT COUNT(*)::int c FROM "RevisionChapter" t LEFT JOIN "User" p ON t."userId"=p."id" WHERE p."id" IS NULL`],
    ["RevisionLog.userId -> User", `SELECT COUNT(*)::int c FROM "RevisionLog" t LEFT JOIN "User" p ON t."userId"=p."id" WHERE p."id" IS NULL`],
    ["PracticeEntry.userId -> User", `SELECT COUNT(*)::int c FROM "PracticeEntry" t LEFT JOIN "User" p ON t."userId"=p."id" WHERE p."id" IS NULL`],
    ["Mistake.userId -> User", `SELECT COUNT(*)::int c FROM "Mistake" t LEFT JOIN "User" p ON t."userId"=p."id" WHERE p."id" IS NULL`],
    ["Goal.userId -> User", `SELECT COUNT(*)::int c FROM "Goal" t LEFT JOIN "User" p ON t."userId"=p."id" WHERE p."id" IS NULL`],
  ];
  let orphans = 0;
  for (const [name, sql] of fkChecks) {
    const r = await prisma.$queryRawUnsafe<{ c: number }[]>(sql);
    const flag = r[0].c === 0 ? "OK" : "!! ORPHANS";
    if (r[0].c > 0) orphans += r[0].c;
    console.log(`  [${flag}] ${name.padEnd(42)} ${r[0].c}`);
  }

  console.log("\n=== 3. FK constraints (delete rule) ===");
  const fks = await prisma.$queryRawUnsafe<{
    child_table: string; constraint_name: string; parent_table: string; on_delete: string;
  }[]>(`
    SELECT tbl.relname AS child_table, c.conname AS constraint_name,
           ref.relname AS parent_table, c.confdeltype AS on_delete
    FROM pg_constraint c
    JOIN pg_class tbl ON tbl.oid = c.conrelid
    JOIN pg_namespace n ON n.oid = tbl.relnamespace
    JOIN pg_class ref ON ref.oid = c.confrelid
    WHERE c.contype = 'f' AND n.nspname = 'public'
    ORDER BY tbl.relname, c.conname
  `);
  const nonCascade: string[] = [];
  for (const fk of fks) {
    const rule = DELETE_RULE[fk.on_delete] ?? fk.on_delete;
    if (rule !== "CASCADE") nonCascade.push(`${fk.child_table} -> ${fk.parent_table} (${rule})`);
    console.log(`  ${fk.child_table.padEnd(18)} -> ${fk.parent_table.padEnd(10)} ON DELETE ${rule}`);
  }

  console.log("\n=== 4. Who is connected right now ===");
  const conns = await prisma.$queryRawUnsafe<{ app: string; c: number }[]>(`
    SELECT COALESCE(application_name, '(none)') AS app, COUNT(*)::int AS c
    FROM pg_stat_activity
    WHERE datname = current_database()
    GROUP BY 1 ORDER BY 2 DESC
  `);
  for (const c of conns) console.log(`  ${String(c.c).padStart(3)}  ${c.app}`);

  console.log("\n=== VERDICT ===");
  if (orphans === 0) {
    console.log("  Zero orphan rows. Referential integrity is fully intact.");
  } else {
    console.log(`  ${orphans} orphan rows found - needs cleanup!`);
  }
  if (nonCascade.length === 0) {
    console.log("  Every FK is ON DELETE CASCADE - app deletes cannot trigger 23503.");
  } else {
    console.log(`  Non-cascade FKs (these CAN raise 23503 on delete): ${nonCascade.join(", ")}`);
  }
}

main()
  .catch((e) => { console.error(e); process.exitCode = 1; })
  .finally(() => prisma.$disconnect());
