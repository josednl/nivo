import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { PostsRepository } from '../infrastructure/posts.repository.js';

export interface CreatePostInput {
  content: string;
}

export interface CreatePostViewer {
  id: string;
  name: string;
}

@Injectable()
export class CreatePostService {
  constructor(private readonly repository: PostsRepository) {}

  async create(viewer: CreatePostViewer, input: CreatePostInput) {
    return this.repository.insert({
      id: randomUUID(),
      authorId: viewer.id,
      content: input.content,
    });
  }
}
