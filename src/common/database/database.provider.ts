import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';

export const DATABASE_CONNECTION = 'DATABASE_CONNECTION';

const connectionString = process.env.DATABASE_URL ?? 'postgresql://nivo:nivo@localhost:5432/nivo';

const client = postgres(connectionString);
export const db = drizzle(client);

export type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];
export type DbHandle = typeof db | Transaction;

export const databaseProvider = {
  provide: DATABASE_CONNECTION,
  useValue: db,
};
