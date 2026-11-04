import 'dotenv/config';
import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { db } from '#common/database/index.js';
import * as schema from './auth.schema.js';

const baseURL = process.env.BETTER_AUTH_URL ?? 'http://localhost:3000';
const trustedOrigins = process.env.BETTER_AUTH_TRUSTED_ORIGINS?.split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: 'pg',
    schema,
  }),
  baseURL,
  secret: process.env.BETTER_AUTH_SECRET,
  ...(trustedOrigins?.length ? { trustedOrigins } : {}),
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: false,
  },
});
