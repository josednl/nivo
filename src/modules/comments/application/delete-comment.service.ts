import { Injectable } from '@nestjs/common';
import { ForbiddenError, NotFoundError } from '#common/errors/index.js';
import { CommentsRepository } from '../infrastructure/comments.repository.js';

export interface DeleteCommentViewer {
  id: string;
}

@Injectable()
export class DeleteCommentService {
  constructor(private readonly repository: CommentsRepository) {}

  async delete(viewer: DeleteCommentViewer, id: string): Promise<string> {
    const existing = await this.repository.findById(id);
    if (!existing) {
      throw new NotFoundError('Comment not found', { id });
    }
    if (existing.authorId !== viewer.id) {
      throw new ForbiddenError('Only the author can delete this comment', { id });
    }
    await this.repository.delete(id);
    return id;
  }
}
