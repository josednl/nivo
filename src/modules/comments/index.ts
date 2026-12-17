export { CommentsModule } from './comments.module.js';

export { CreateCommentService } from './application/create-comment.service.js';
export type {
  CreateCommentInput,
  CreateCommentViewer,
} from './application/create-comment.service.js';

export { ListCommentsService } from './application/list-comments.service.js';

export { DeleteCommentService } from './application/delete-comment.service.js';
export type { DeleteCommentViewer } from './application/delete-comment.service.js';

export { CommentsResolver } from './presentation/comments.resolver.js';
export { CommentType } from './presentation/comments.types.js';
export type { DeleteCommentResult, ListCommentsArgs } from './presentation/comments.types.js';
