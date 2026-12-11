import { z } from 'zod';

export const deleteCommentSchema = z.string().trim().min(1);
