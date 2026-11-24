import { z } from 'zod';

export const getPostSchema = z.string().trim().min(1);
export type GetPostInput = z.infer<typeof getPostSchema>;
