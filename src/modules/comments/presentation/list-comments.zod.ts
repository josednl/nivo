import { z } from 'zod';
import type { ListCommentsArgs } from './comments.types.js';

export const listCommentsSchema = z.object({
  postId: z.string().trim().min(1),
  offset: z.number().int().nonnegative().default(0),
  limit: z.number().int().min(1).max(50).default(20),
}) satisfies z.ZodType<ListCommentsArgs>;
