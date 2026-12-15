import { sql, type Kysely } from "kysely";

export async function up(db: Kysely<unknown>): Promise<void> {
  // Os modelos que cada CLI informou na última sincronização que deu certo. Sem linha, a CLI ainda
  // não foi sincronizada.
  await db.schema
    .createTable("model_catalogs")
    .addColumn("cli", "text", (col) => col.primaryKey().check(sql`cli in ('claude', 'codex', 'grok', 'agy')`))
    .addColumn("models", "jsonb", (col) => col.notNull())
    .addColumn("synced_at", "timestamptz", (col) => col.notNull().defaultTo(sql`now()`))
    .execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema.dropTable("model_catalogs").execute();
}
