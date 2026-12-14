import { Module } from '@nestjs/common';
import { AuthModule } from '#modules/auth/index.js';
import { CreateNotificationService } from './application/create-notification.service.js';
import { CountUnreadNotificationsService } from './application/count-unread-notifications.service.js';
import { DeletePostNotificationsService } from './application/delete-post-notifications.service.js';
import { ListNotificationsService } from './application/list-notifications.service.js';
import { MarkAllNotificationsReadService } from './application/mark-all-notifications-read.service.js';
import { MarkNotificationReadService } from './application/mark-notification-read.service.js';
import { NotificationsRepository } from './infrastructure/notifications.repository.js';
import { NotificationsResolver } from './presentation/notifications.resolver.js';

@Module({
  imports: [AuthModule],
  providers: [
    NotificationsRepository,
    CreateNotificationService,
    DeletePostNotificationsService,
    ListNotificationsService,
    CountUnreadNotificationsService,
    MarkNotificationReadService,
    MarkAllNotificationsReadService,
    NotificationsResolver,
  ],
  exports: [
    CreateNotificationService,
    DeletePostNotificationsService,
    ListNotificationsService,
    CountUnreadNotificationsService,
    MarkNotificationReadService,
    MarkAllNotificationsReadService,
    NotificationsResolver,
  ],
})
export class NotificationsModule {}
