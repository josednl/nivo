import { z } from 'zod';
import type { UpdateProfileInput } from '../application/update-profile.service.js';

export const updateProfileSchema: z.ZodType<UpdateProfileInput> = z.object({
  displayName: z.string().trim().min(1).max(80).optional(),
  handle: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9_]{3,30}$/)
    .optional(),
  bio: z.string().max(300).nullable().optional(),
});
