import BetterSqlite3 from 'better-sqlite3';
import { Kysely, SqliteDialect } from 'kysely';
import type { Database } from './types.js';
import { sql as migrationSql } from './migrations/001_create_tasks.js';

export function createDatabase(dbPath: string): Kysely<Database> {
  const sqlite = new BetterSqlite3(dbPath);
  sqlite.pragma('journal_mode = WAL');
  sqlite.pragma('foreign_keys = ON');

  // Run migrations
  sqlite.exec(migrationSql);

  return new Kysely<Database>({
    dialect: new SqliteDialect({ database: sqlite }),
  });
}
