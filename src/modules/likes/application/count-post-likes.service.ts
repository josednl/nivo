import { Injectable } from '@nestjs/common';
import { LikesRepository } from '../infrastructure/likes.repository.js';

@Injectable()
export class CountPostLikesService {
  constructor(private readonly repository: LikesRepository) {}

  async count(postId: string): Promise<number> {
    return this.repository.countByPostId(postId);
  }
}
