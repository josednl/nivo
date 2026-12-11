import { z } from 'zod';
import type { CreateCommentInput } from '../application/create-comment.service.js';

export const createCommentSchema = z.object({
  postId: z.string().trim().min(1),
  content: z.string().trim().min(1).max(280),
}) satisfies z.ZodType<CreateCommentInput>;
