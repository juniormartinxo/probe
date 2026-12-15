import { sql } from "kysely";
import pg from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createDatabase, type Db } from "../src/db/database.ts";
import { migrateTo } from "../src/db/migrator.ts";
import { testDatabaseUrl } from "./support/database-url.ts";

const assessmentTables = ["stage_assessments", "impact_assessments", "conflict_assessments", "option_assessments", "plan_assessments"];

// Os motivos que o código anterior à 0022 gravava; `invalid_output` não muda de nome.
const jevReasons = ["invalid_output", "jev_error", "jev_not_configured", "jev_rate_limited", "jev_unauthenticated", "jev_unavailable"];
const assessorReasons = jevReasons.map((reason) => reason.replace("jev_", "assessor_"));

// Banco descartável no mesmo servidor do banco de teste: a migration roda sobre Avaliações já
// gravadas, o que o banco de teste (migrado vazio) não exercita.
const url = new URL(testDatabaseUrl());
const database = `${url.pathname.slice(1)}_migration_0022`;
const quotedDatabase = `"${database.replaceAll('"', '""')}"`;

// Apagar um banco força um checkpoint no servidor inteiro: com outras suítes gravando nele, pode passar
// dos 10 s que um hook tem por padrão.
const ADMIN_TIMEOUT_MS = 60_000;

async function asAdmin(run: (admin: pg.Client) => Promise<unknown>): Promise<void> {
  const adminUrl = new URL(url);
  adminUrl.pathname = "/postgres";
  const admin = new pg.Client({ connectionString: adminUrl.toString(), connectionTimeoutMillis: 5000 });
  await admin.connect();
  try {
    await run(admin);
  } finally {
    await admin.end();
  }
}

let db: Db;

beforeAll(async () => {
  await asAdmin(async (admin) => {
    await admin.query(`drop database if exists ${quotedDatabase} with (force)`);
    await admin.query(`create database ${quotedDatabase}`);
  });
  const databaseUrl = new URL(url);
  databaseUrl.pathname = `/${database}`;
  db = createDatabase(databaseUrl.toString());
}, ADMIN_TIMEOUT_MS);

afterAll(async () => {
  await db.destroy();
  await asAdmin((admin) => admin.query(`drop database ${quotedDatabase} with (force)`));
}, ADMIN_TIMEOUT_MS);

const id = async (insert: ReturnType<typeof sql<{ id: string }>>) => (await insert.execute(db)).rows[0]!.id;

// Uma Avaliação falha por motivo em cada tabela, com as colunas de antes da 0022.
async function recordFailedAssessments(): Promise<void> {
  const process = await id(sql`insert into processes (original_description, stage_points_version) values ('Problema', 1) returning id`);
  const failed = sql`'failed', 'modelo-pedido', 'rubrica-1', reason from unnest(${jevReasons}::text[]) reason`;
  const outcome = sql`status, requested_model, rubric_revision, failure_reason`;

  await sql`insert into stage_assessments (process_id, stage, ${outcome}) select ${process}, 'P', ${failed}`.execute(db);

  const constraint = await id(sql`insert into constraints (process_id, statement) values (${process}, 'Prazo') returning id`);
  const revision = await id(
    sql`insert into constraint_revisions (process_id, constraint_id) values (${process}, ${constraint}) returning id`,
  );
  await sql`insert into stage_confirmations (process_id, stage) values (${process}, 'R')`.execute(db);
  await sql`insert into impact_assessments (process_id, constraint_revision_id, stage, ${outcome})
    select ${process}, ${revision}::uuid, 'R', ${failed}`.execute(db);

  const conflictCheck = await id(
    sql`insert into conflict_checks (process_id, subject_answer_version_ids) values (${process}, array[gen_random_uuid()]) returning id`,
  );
  await sql`insert into conflict_assessments (process_id, check_id, ${outcome}) select ${process}, ${conflictCheck}::uuid, ${failed}`.execute(db);

  const optionCheck = await id(sql`insert into option_checks (process_id) values (${process}) returning id`);
  await sql`insert into option_assessments (process_id, check_id, ${outcome}) select ${process}, ${optionCheck}::uuid, ${failed}`.execute(db);

  const option = await id(
    sql`insert into options (process_id, statement, origin, accepted_at) values (${process}, 'Opção', 'user', now()) returning id`,
  );
  const chosenOption = await id(sql`insert into chosen_options (process_id, option_id) values (${process}, ${option}) returning id`);
  const element = await id(
    sql`insert into execution_plan_elements (process_id, element, text) values (${process}, 'first_step', 'Começar') returning id`,
  );
  await sql`insert into plan_assessments (process_id, element_id, chosen_option_id, ${outcome})
    select ${process}, ${element}::uuid, ${chosenOption}::uuid, ${failed}`.execute(db);
}

async function failureReasons(): Promise<Record<string, string[]>> {
  const reasons: Record<string, string[]> = {};
  for (const table of assessmentTables) {
    const { rows } = await sql<{ failureReason: string }>`select failure_reason from ${sql.table(table)}`.execute(db);
    reasons[table] = rows.map((row) => row.failureReason).sort();
  }
  return reasons;
}

const inEveryTable = (reasons: string[]) => Object.fromEntries(assessmentTables.map((table) => [table, reasons.toSorted()]));

async function expectAssessmentsImmutable(): Promise<void> {
  for (const table of assessmentTables) {
    await expect(sql`update ${sql.table(table)} set message = 'alterada'`.execute(db)).rejects.toThrow(/não pode ser alterado/);
  }
}

// Uma sequência só: o segundo teste desce a migration que o primeiro subiu, com as mesmas Avaliações.
describe("migration 0022 over failed Assessments already recorded", () => {
  it("renames the failure reasons on the way up and attributes the Assessments to the Jev", async () => {
    await migrateTo(db, "0021_model_catalogs");
    await recordFailedAssessments();

    await migrateTo(db, "0022_assessors");

    expect(await failureReasons()).toEqual(inEveryTable(assessorReasons));
    for (const table of assessmentTables) {
      const { rows } = await sql<{ assessor: string }>`select distinct assessor from ${sql.table(table)}`.execute(db);
      expect(rows).toEqual([{ assessor: "jev" }]);
    }
    await expectAssessmentsImmutable();
  });

  it("restores the failure reasons on the way down", async () => {
    await migrateTo(db, "0021_model_catalogs");

    expect(await failureReasons()).toEqual(inEveryTable(jevReasons));
    await expectAssessmentsImmutable();
  });
});
