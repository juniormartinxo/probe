import { sql, type Kysely } from "kysely";

export async function up(db: Kysely<unknown>): Promise<void> {
  // O executor chama as CLIs direto, com a conta autenticada no host. As falhas que eram do Cloak
  // passam a ser da CLI; a mensagem gravada continua dizendo o que houve.
  await sql`update ai_request_attempts set failure_reason = case failure_reason
      when 'cloak_unauthenticated' then 'cli_unauthenticated'
      when 'cloak_unavailable' then 'cli_unavailable'
      else 'cli_error' end
    where failure_reason in ('cloak_unauthenticated', 'cloak_unavailable', 'cloak_profile_not_found', 'cloak_error')`.execute(db);

  await db.schema.alterTable("ai_request_attempts").dropConstraint("ai_request_attempts_cloak_profile").execute();
  await db.schema
    .alterTable("ai_request_attempts")
    .dropColumn("cloak_profile_name")
    .dropColumn("cloak_profile_source")
    .execute();
  await db.schema.alterTable("settings").dropColumn("cloak_profile_name").execute();
}

// As colunas voltam vazias: o perfil de cada tentativa não é recuperado, e as falhas seguem como da CLI.
export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema.alterTable("settings").addColumn("cloak_profile_name", "text").execute();
  await db.schema
    .alterTable("ai_request_attempts")
    .addColumn("cloak_profile_source", "text", (col) => col.check(sql`cloak_profile_source in ('directory', 'explicit')`))
    .addColumn("cloak_profile_name", "text")
    .execute();
  await db.schema
    .alterTable("ai_request_attempts")
    .addCheckConstraint(
      "ai_request_attempts_cloak_profile",
      sql`(cloak_profile_name is not null) = (cloak_profile_source is not distinct from 'explicit')`,
    )
    .execute();
}
