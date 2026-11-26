import { z } from 'zod';
import type { UpdatePostInput } from '../application/update-post.service.js';

export const updatePostSchema = z.object({
  content: z.string().trim().min(1).max(280).optional(),
}) satisfies z.ZodType<UpdatePostInput>;
