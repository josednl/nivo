import { z } from 'zod';
import type { FeedArgs } from './posts.types.js';

export const feedSchema = z.object({
  offset: z.number().int().nonnegative().default(0),
  limit: z.number().int().min(1).max(50).default(20),
}) satisfies z.ZodType<FeedArgs>;
