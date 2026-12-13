import { Injectable } from '@nestjs/common';
import { NotFoundError } from '#common/errors/index.js';
import { type DbHandle } from '#common/database/index.js';
import { PostsRepository } from '../infrastructure/posts.repository.js';

@Injectable()
export class GetPostService {
  constructor(private readonly repository: PostsRepository) {}

  async get(id: string, tx?: DbHandle) {
    const post = await this.repository.findById(id, tx);
    if (!post) {
      throw new NotFoundError('Post not found', { id });
    }
    return post;
  }
}
