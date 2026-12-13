import { Module } from '@nestjs/common';
import { CreateNotificationService } from './application/create-notification.service.js';
import { DeletePostNotificationsService } from './application/delete-post-notifications.service.js';
import { NotificationsRepository } from './infrastructure/notifications.repository.js';

@Module({
  providers: [NotificationsRepository, CreateNotificationService, DeletePostNotificationsService],
  exports: [CreateNotificationService, DeletePostNotificationsService],
})
export class NotificationsModule {}
