import { drizzle } from 'drizzle-orm/postgres-js';
import { migrate } from 'drizzle-orm/postgres-js/migrator';
import postgres from 'postgres';

function getDatabaseUrl(): string {
  const databaseUrl = process.env.DATABASE_URL;

  if (!databaseUrl) {
    throw new Error('DATABASE_URL is required for e2e tests');
  }

  const databaseName = new URL(databaseUrl).pathname.slice(1);

  if (!databaseName.endsWith('_test')) {
    throw new Error(`E2E tests must run against a *_test database, got "${databaseName}"`);
  }

  return databaseUrl;
}

export async function prepareTestDatabase(): Promise<void> {
  const databaseUrl = getDatabaseUrl();
  const url = new URL(databaseUrl);
  const databaseName = url.pathname.slice(1);
  const adminUrl = new URL(url);
  adminUrl.pathname = '/postgres';

  const admin = postgres(adminUrl.toString(), { max: 1 });

  try {
    const existing = await admin`
      SELECT 1 FROM pg_database WHERE datname = ${databaseName}
    `;

    if (existing.length === 0) {
      const escapedName = databaseName.replace(/"/g, '""');
      await admin.unsafe(`CREATE DATABASE "${escapedName}"`);
    }
  } finally {
    await admin.end();
  }

  const client = postgres(databaseUrl, { max: 1 });

  try {
    await migrate(drizzle(client), { migrationsFolder: './drizzle/migrations' });
  } finally {
    await client.end();
  }
}

export async function truncateDatabase(): Promise<void> {
  const client = postgres(getDatabaseUrl(), { max: 1 });

  try {
    await client.unsafe(
      'TRUNCATE TABLE "user", "session", "account", "verification" RESTART IDENTITY CASCADE',
    );
  } finally {
    await client.end();
  }
}

export const truncateAuthTables = truncateDatabase;
