import { z } from 'zod';
import type { CreatePostInput } from './posts.types.js';

export const createPostSchema = z.object({
  content: z.string().trim().min(1).max(280),
}) satisfies z.ZodType<CreatePostInput>;
