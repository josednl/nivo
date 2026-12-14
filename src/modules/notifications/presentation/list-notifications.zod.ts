import { z } from 'zod';
import type { ListNotificationsArgs } from './notifications.types.js';

export const listNotificationsSchema = z.object({
  offset: z.number().int().nonnegative().default(0),
  limit: z.number().int().min(1).max(50).default(20),
}) satisfies z.ZodType<ListNotificationsArgs>;
