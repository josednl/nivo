export { PostsModule } from './posts.module.js';

export { CreatePostService } from './application/create-post.service.js';
export type { CreatePostInput, CreatePostViewer } from './application/create-post.service.js';

export { FeedService } from './application/feed.service.js';
export type { FeedViewer } from './application/feed.service.js';

export { GetPostService } from './application/get-post.service.js';

export { UpdatePostService } from './application/update-post.service.js';
export type { UpdatePostInput, UpdatePostViewer } from './application/update-post.service.js';

export { DeletePostService } from './application/delete-post.service.js';
export type { DeletePostViewer } from './application/delete-post.service.js';

export { PostsResolver } from './presentation/posts.resolver.js';
export type { PostType, DeletePostResult, FeedArgs } from './presentation/posts.types.js';
