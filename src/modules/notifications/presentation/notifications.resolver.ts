import { UseGuards } from '@nestjs/common';
import { Args, Int, Mutation, Query, Resolver } from '@nestjs/graphql';
import { AuthGuard, CurrentUser } from '#modules/auth/index.js';
import { ZodValidationPipe, type AuthUser } from '#common/graphql/index.js';
import { ListNotificationsService } from '../application/list-notifications.service.js';
import { CountUnreadNotificationsService } from '../application/count-unread-notifications.service.js';
import { MarkNotificationReadService } from '../application/mark-notification-read.service.js';
import { MarkAllNotificationsReadService } from '../application/mark-all-notifications-read.service.js';
import { listNotificationsSchema } from './list-notifications.zod.js';
import { markNotificationReadSchema } from './mark-notification-read.zod.js';
import { ListNotificationsArgs, NotificationType } from './notifications.types.js';

@Resolver(() => NotificationType)
export class NotificationsResolver {
  constructor(
    private readonly listNotificationsService: ListNotificationsService,
    private readonly countUnreadNotificationsService: CountUnreadNotificationsService,
    private readonly markNotificationReadService: MarkNotificationReadService,
    private readonly markAllNotificationsReadService: MarkAllNotificationsReadService,
  ) {}

  private toNotificationType(row: {
    id: string;
    recipientId: string;
    actorId: string;
    type: string;
    postId: string | null;
    readAt: Date | null;
    createdAt: Date;
  }): NotificationType {
    const result = new NotificationType();
    result.id = row.id;
    result.recipientId = row.recipientId;
    result.actorId = row.actorId;
    result.type = row.type;
    result.postId = row.postId ?? null;
    result.readAt = row.readAt;
    result.createdAt = row.createdAt;
    return result;
  }

  @Query(() => [NotificationType], { name: 'notifications' })
  @UseGuards(AuthGuard)
  async notifications(
    @CurrentUser() viewer: AuthUser,
    @Args(new ZodValidationPipe(listNotificationsSchema)) args: ListNotificationsArgs,
  ): Promise<NotificationType[]> {
    const offset = args.offset ?? 0;
    const limit = Math.min(args.limit ?? 20, 50);
    const rows = await this.listNotificationsService.list({ id: viewer.id }, offset, limit);
    return rows.map((row) => this.toNotificationType(row));
  }

  @Query(() => Int, { name: 'unreadNotificationCount' })
  @UseGuards(AuthGuard)
  async unreadNotificationCount(@CurrentUser() viewer: AuthUser): Promise<number> {
    return this.countUnreadNotificationsService.count({ id: viewer.id });
  }

  @Mutation(() => NotificationType, { name: 'markNotificationRead' })
  @UseGuards(AuthGuard)
  async markNotificationRead(
    @CurrentUser() viewer: AuthUser,
    @Args('id', new ZodValidationPipe(markNotificationReadSchema)) id: string,
  ): Promise<NotificationType> {
    const notification = await this.markNotificationReadService.mark({ id: viewer.id }, id);
    return this.toNotificationType(notification);
  }

  @Mutation(() => Int, { name: 'markAllNotificationsRead' })
  @UseGuards(AuthGuard)
  async markAllNotificationsRead(@CurrentUser() viewer: AuthUser): Promise<number> {
    return this.markAllNotificationsReadService.markAll({ id: viewer.id });
  }
}
