import { Injectable } from '@nestjs/common';
import { CommentsRepository } from '../infrastructure/comments.repository.js';

@Injectable()
export class ListCommentsService {
  constructor(private readonly repository: CommentsRepository) {}

  async list(postId: string, offset: number, limit: number) {
    return this.repository.listByPostId(postId, offset, limit);
  }
}
