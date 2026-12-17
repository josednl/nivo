export interface NotificationCreatedPayload {
  id: string;
  recipientId: string;
  actorId: string;
  type: string;
  postId: string | null;
  readAt: Date | null;
  createdAt: Date;
}

export interface PostLikeCountUpdatedPayload {
  postId: string;
  likeCount: number;
}

export const REALTIME_EVENT = {
  NOTIFICATION_CREATED: 'notification.created',
  POST_LIKE_COUNT_UPDATED: 'post.likeCountUpdated',
} as const;

export type RealtimeEventName = (typeof REALTIME_EVENT)[keyof typeof REALTIME_EVENT];
