import { Migrator, type Migration, type MigrationResultSet } from "kysely/migration";
import type { Db } from "./database.ts";
import * as m0001 from "./migrations/0001_processes.ts";
import * as m0002 from "./migrations/0002_conversations.ts";
import * as m0003 from "./migrations/0003_ai_requests.ts";
import * as m0004 from "./migrations/0004_problem_statements.ts";
import * as m0005 from "./migrations/0005_blocks.ts";
import * as m0006 from "./migrations/0006_settings.ts";
import * as m0007 from "./migrations/0007_block_syntheses.ts";
import * as m0008 from "./migrations/0008_cloak_profiles.ts";
import * as m0009 from "./migrations/0009_stage_assessments.ts";
import * as m0010 from "./migrations/0010_cli_choice.ts";
import * as m0011 from "./migrations/0011_stage_r.ts";
import * as m0012 from "./migrations/0012_reassessment.ts";
import * as m0013 from "./migrations/0013_conflicts.ts";
import * as m0014 from "./migrations/0014_options.ts";
import * as m0015 from "./migrations/0015_stage_b.ts";
import * as m0016 from "./migrations/0016_stage_e.ts";
import * as m0017 from "./migrations/0017_finalization.ts";
import * as m0018 from "./migrations/0018_derivations.ts";
import * as m0019 from "./migrations/0019_spinoffs.ts";
import * as m0020 from "./migrations/0020_direct_clis.ts";
import * as m0021 from "./migrations/0021_model_catalogs.ts";
import * as m0022 from "./migrations/0022_assessors.ts";

// Lista explícita, em ordem: o nome é a chave gravada na tabela de controle do Kysely.
const migrations: Record<string, Migration> = {
  "0001_processes": m0001,
  "0002_conversations": m0002,
  "0003_ai_requests": m0003,
  "0004_problem_statements": m0004,
  "0005_blocks": m0005,
  "0006_settings": m0006,
  "0007_block_syntheses": m0007,
  "0008_cloak_profiles": m0008,
  "0009_stage_assessments": m0009,
  "0010_cli_choice": m0010,
  "0011_stage_r": m0011,
  "0012_reassessment": m0012,
  "0013_conflicts": m0013,
  "0014_options": m0014,
  "0015_stage_b": m0015,
  "0016_stage_e": m0016,
  "0017_finalization": m0017,
  "0018_derivations": m0018,
  "0019_spinoffs": m0019,
  "0020_direct_clis": m0020,
  "0021_model_catalogs": m0021,
  "0022_assessors": m0022,
};

function migrator(db: Db): Migrator {
  return new Migrator({ db, provider: { getMigrations: async () => migrations } });
}

function reportResults({ error, results }: MigrationResultSet): void {
  if (!error && results?.length === 0) console.log("Nenhuma migration a executar.");
  for (const result of results ?? []) {
    console.log(`${result.direction} ${result.migrationName}: ${result.status}`);
  }
  if (error) throw error;
}

export async function migrateToLatest(db: Db): Promise<void> {
  reportResults(await migrator(db).migrateToLatest());
}

// Sobe ou desce até a migration indicada, que fica como a última aplicada.
export async function migrateTo(db: Db, name: string): Promise<void> {
  reportResults(await migrator(db).migrateTo(name));
}

export async function migrateDown(db: Db): Promise<void> {
  reportResults(await migrator(db).migrateDown());
}
