import { Injectable } from '@nestjs/common';
import { ForbiddenError, NotFoundError } from '#common/errors/index.js';
import { PostsRepository, type PostPatch } from '../infrastructure/posts.repository.js';

export interface UpdatePostInput {
  content?: string;
}

export interface UpdatePostViewer {
  id: string;
  name: string;
}

@Injectable()
export class UpdatePostService {
  constructor(private readonly repository: PostsRepository) {}

  async update(viewer: UpdatePostViewer, id: string, input: UpdatePostInput) {
    const existing = await this.repository.findById(id);
    if (!existing) {
      throw new NotFoundError('Post not found', { id });
    }
    if (existing.authorId !== viewer.id) {
      throw new ForbiddenError('Only the author can update this post', { id });
    }

    const patch: PostPatch = {};
    if (input.content !== undefined) patch.content = input.content;

    if (Object.keys(patch).length === 0) {
      return existing;
    }

    const updated = await this.repository.update(id, patch);
    if (!updated) {
      throw new NotFoundError('Post not found', { id });
    }
    return updated;
  }
}
