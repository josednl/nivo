import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';

export const DATABASE_CONNECTION = 'DATABASE_CONNECTION';

const connectionString =
  process.env.DATABASE_URL ?? 'postgresql://nivo:nivo@localhost:5432/nivo';

const client = postgres(connectionString);
export const db = drizzle(client);

export const databaseProvider = {
  provide: DATABASE_CONNECTION,
  useValue: db,
};
