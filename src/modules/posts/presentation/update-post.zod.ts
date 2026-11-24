import { z } from 'zod';
import type { UpdatePostInput } from './posts.types.js';

export const updatePostSchema = z.object({
  content: z.string().trim().min(1).max(280).optional(),
}) satisfies z.ZodType<UpdatePostInput>;
