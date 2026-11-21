import { z } from 'zod';

export const getProfileSchema = z.object({
  handle: z.string().trim().min(1).max(30),
});
