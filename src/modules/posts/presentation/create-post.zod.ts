import { z } from 'zod';
import type { CreatePostInput } from '../application/create-post.service.js';

export const createPostSchema = z.object({
  content: z.string().trim().min(1).max(280),
}) satisfies z.ZodType<CreatePostInput>;
