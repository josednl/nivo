import { z } from 'zod';
import type { FollowListArgs } from './follows.types.js';

export const followListSchema = z.object({
  userId: z.string().trim().min(1),
  offset: z.number().int().nonnegative().default(0),
  limit: z.number().int().min(1).max(50).default(20),
}) satisfies z.ZodType<FollowListArgs>;
