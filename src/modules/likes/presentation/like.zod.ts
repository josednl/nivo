import { z } from 'zod';
import type { LikeInput } from '../application/like-post.service.js';

export const likeSchema = z.object({
  postId: z.string().trim().min(1),
}) satisfies z.ZodType<LikeInput>;
