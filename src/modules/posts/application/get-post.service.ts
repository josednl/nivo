import { Injectable } from '@nestjs/common';
import { NotFoundError } from '#common/errors/index.js';
import { PostsRepository } from '../infrastructure/posts.repository.js';

@Injectable()
export class GetPostService {
  constructor(private readonly repository: PostsRepository) {}

  async get(id: string) {
    const post = await this.repository.findById(id);
    if (!post) {
      throw new NotFoundError('Post not found', { id });
    }
    return post;
  }
}
