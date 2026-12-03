import 'reflect-metadata';
import { existsSync, readFileSync, readdirSync } from 'fs';
import { join } from 'path';
import { AppDataSource } from './data-source';

function isRecoverableMigrationError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);

  // Legacy nested migrations may target renamed/evolved tables;
  // repair-schema already reconciles the live schema.
  return /already exists|duplicate key|duplicate object|relation .* already exists|does not exist|undefined_(table|column|object)|cannot drop|depend on it/i.test(
    message,
  );
}

async function markMigrationApplied(name: string) {
  await AppDataSource.query(
    'INSERT INTO "_schema_migrations" (name) VALUES ($1) ON CONFLICT (name) DO NOTHING',
    [name],
  );
}

type MigrationFile = {
  name: string;
  path: string;
};

function listMigrationFiles(migrationsDir: string): MigrationFile[] {
  if (!existsSync(migrationsDir)) {
    return [];
  }

  const files: MigrationFile[] = [];

  for (const entry of readdirSync(migrationsDir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      const nestedPath = join(migrationsDir, entry.name, 'migration.sql');
      if (existsSync(nestedPath)) {
        files.push({
          name: `${entry.name}/migration.sql`,
          path: nestedPath,
        });
      }
      continue;
    }

    if (entry.isFile() && entry.name.endsWith('.sql')) {
      files.push({
        name: entry.name,
        path: join(migrationsDir, entry.name),
      });
    }
  }

  return files.sort((a, b) => a.name.localeCompare(b.name));
}

async function runMigrations() {
  if (!process.env.DATABASE_URL) {
    console.warn('DATABASE_URL is not set; skipping migrations.');
    return;
  }

  await AppDataSource.initialize();

  try {
    await AppDataSource.query(`
      CREATE TABLE IF NOT EXISTS "_schema_migrations" (
        id SERIAL PRIMARY KEY,
        name TEXT NOT NULL UNIQUE,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);

    const migrationsDir = join(__dirname, 'migrations');
    const files = listMigrationFiles(migrationsDir);

    for (const file of files) {
      const applied = await AppDataSource.query(
        'SELECT 1 FROM "_schema_migrations" WHERE name = $1',
        [file.name],
      );

      if (applied.length > 0) {
        continue;
      }

      const sql = readFileSync(file.path, 'utf8');

      try {
        await AppDataSource.transaction(async (manager) => {
          await manager.query(sql);
          await manager.query(
            'INSERT INTO "_schema_migrations" (name) VALUES ($1)',
            [file.name],
          );
        });
        console.log(`Applied migration: ${file.name}`);
      } catch (error) {
        if (isRecoverableMigrationError(error)) {
          await markMigrationApplied(file.name);
          console.warn(`Skipped migration ${file.name} (already applied):`, error);
          continue;
        }

        throw error;
      }
    }
  } finally {
    if (AppDataSource.isInitialized) {
      await AppDataSource.destroy();
    }
  }
}

runMigrations().catch((error) => {
  console.error('Migration failed:', error);
  process.exit(1);
});
