import { z } from 'zod';

export const markNotificationReadSchema = z.string().trim().min(1);
export type MarkNotificationReadInput = z.infer<typeof markNotificationReadSchema>;
