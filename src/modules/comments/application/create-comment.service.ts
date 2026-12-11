import { Injectable } from '@nestjs/common';
import { NotFoundError } from '#common/errors/index.js';
import { isForeignKeyViolation } from '#common/errors/index.js';
import { randomUUID } from 'node:crypto';
import { CommentsRepository } from '../infrastructure/comments.repository.js';

export interface CreateCommentInput {
  postId: string;
  content: string;
}

export interface CreateCommentViewer {
  id: string;
  name: string;
}

@Injectable()
export class CreateCommentService {
  constructor(private readonly repository: CommentsRepository) {}

  async create(viewer: CreateCommentViewer, input: CreateCommentInput) {
    const postId = input.postId;

    try {
      return await this.repository.insert({
        id: randomUUID(),
        postId,
        authorId: viewer.id,
        content: input.content,
      });
    } catch (error) {
      if (isForeignKeyViolation(error)) {
        throw new NotFoundError('Post not found', { postId });
      }
      throw error;
    }
  }
}
