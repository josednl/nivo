import 'dotenv/config';
import { prepareTestDatabase } from './database.js';

const testDatabaseUrl = process.env.TEST_DATABASE_URL;

if (testDatabaseUrl) {
  process.env.DATABASE_URL = testDatabaseUrl;
} else {
  const url = new URL(process.env.DATABASE_URL ?? 'postgresql://nivo:nivo@localhost:5432/nivo');
  url.pathname = `${url.pathname.replace(/\/$/, '')}_test`;
  process.env.DATABASE_URL = url.toString();
}

process.env.BETTER_AUTH_SECRET =
  process.env.BETTER_AUTH_SECRET ?? 'test-secret-test-secret-test-secret-1234';
process.env.BETTER_AUTH_URL = process.env.BETTER_AUTH_URL ?? 'http://localhost:3000';
process.env.REDIS_URL = process.env.REDIS_URL ?? 'redis://localhost:6379';

await prepareTestDatabase();
