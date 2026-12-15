import { sql, type Kysely } from "kysely";

const assessmentTables = ["stage_assessments", "impact_assessments", "conflict_assessments", "option_assessments", "plan_assessments"];

const isAssessor = sql`assessor in ('jev', 'clef', 'decisions')`;

// Uma Avaliação fica como foi gravada: o gatilho `<tabela>_immutable` recusa qualquer UPDATE. Trocar o
// nome do motivo da falha não muda o que ela registra, então o gatilho fica desligado só em volta dessa
// troca. Sem isso, a migration aborta em qualquer banco que já tenha uma Avaliação falha.
const immutability = (table: string, action: "disable" | "enable") =>
  sql`alter table ${sql.table(table)} ${sql.raw(action)} trigger ${sql.id(`${table}_immutable`)}`;

// O Jev deixa de ser o único avaliador: cada Avaliação grava qual a fez, e um deles é o ativo. Tudo o
// que já existe foi feito pelo Jev.
export async function up(db: Kysely<unknown>): Promise<void> {
  for (const table of assessmentTables) {
    await db.schema
      .alterTable(table)
      .addColumn("assessor", "text", (col) => col.notNull().defaultTo("jev").check(isAssessor))
      .execute();
    await db.schema.alterTable(table).alterColumn("assessor", (col) => col.dropDefault()).execute();
    await db.schema.alterTable(table).renameColumn("jev_model", "assessor_model").execute();
    await immutability(table, "disable").execute(db);
    await sql`update ${sql.table(table)} set failure_reason = replace(failure_reason, 'jev_', 'assessor_')
      where failure_reason like 'jev\\_%'`.execute(db);
    await immutability(table, "enable").execute(db);
  }

  // Quem abriu a Pendência: o avaliador (qual, a Avaliação dela diz) ou o usuário.
  await db.schema.alterTable("pendencies").dropConstraint("pendencies_opened_by_check").execute();
  await sql`update pendencies set opened_by = 'assessor' where opened_by = 'jev'`.execute(db);
  await db.schema
    .alterTable("pendencies")
    .addCheckConstraint("pendencies_opened_by_check", sql`opened_by in ('assessor', 'user')`)
    .execute();

  // Linha única; sem ela, o ativo é o Jev. Separada de "settings", cuja linha fixa também os modelos das CLIs.
  await db.schema
    .createTable("assessor_settings")
    .addColumn("id", "boolean", (col) => col.primaryKey().defaultTo(true).check(sql`id`))
    .addColumn("assessor", "text", (col) => col.notNull().check(isAssessor))
    .addColumn("updated_at", "timestamptz", (col) => col.notNull().defaultTo(sql`now()`))
    .execute();
}

// Perde qual avaliador fez cada Avaliação: todas voltam a constar como do Jev.
export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema.dropTable("assessor_settings").execute();

  await db.schema.alterTable("pendencies").dropConstraint("pendencies_opened_by_check").execute();
  await sql`update pendencies set opened_by = 'jev' where opened_by = 'assessor'`.execute(db);
  await db.schema
    .alterTable("pendencies")
    .addCheckConstraint("pendencies_opened_by_check", sql`opened_by in ('jev', 'user')`)
    .execute();

  for (const table of assessmentTables) {
    await immutability(table, "disable").execute(db);
    await sql`update ${sql.table(table)} set failure_reason = replace(failure_reason, 'assessor_', 'jev_')
      where failure_reason like 'assessor\\_%'`.execute(db);
    await immutability(table, "enable").execute(db);
    await db.schema.alterTable(table).renameColumn("assessor_model", "jev_model").execute();
    await db.schema.alterTable(table).dropColumn("assessor").execute();
  }
}
