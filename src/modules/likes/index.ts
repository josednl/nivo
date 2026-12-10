export { LikesModule } from './likes.module.js';

export { LikePostService } from './application/like-post.service.js';
export type { LikeInput, LikeViewer } from './application/like-post.service.js';

export { UnlikePostService } from './application/unlike-post.service.js';
export type { UnlikeInput, UnlikeViewer } from './application/unlike-post.service.js';

export { CountPostLikesService } from './application/count-post-likes.service.js';

export { LikesResolver } from './presentation/likes.resolver.js';
export type { LikeResult, LikeInputType } from './presentation/likes.types.js';
