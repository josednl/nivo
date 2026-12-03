import { z } from 'zod';
import type { FollowInput } from '../application/follow.service.js';

export const followSchema = z.object({
  followingId: z.string().trim().min(1),
}) satisfies z.ZodType<FollowInput>;
