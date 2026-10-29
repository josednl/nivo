import { Controller, Get, Inject, ServiceUnavailableException, Logger } from '@nestjs/common';
import { DATABASE_CONNECTION } from '#common/database/index.js';
import { sql } from 'drizzle-orm';
import type { PostgresJsDatabase } from 'drizzle-orm/postgres-js';

@Controller()
export class AppController {
  private readonly logger = new Logger(AppController.name);

  constructor(
    @Inject(DATABASE_CONNECTION) private readonly db: PostgresJsDatabase,
  ) {}

  @Get()
  async getHello() {
    try {
      await this.db.execute(sql`SELECT 1`);

      return { status: 'ok', db: 'up' };
    } catch (error) {
      this.logger.error('Database connection error:', error);

      throw new ServiceUnavailableException({
        status: 'error',
        db: 'down',
        message: 'Database unavailable',
      });
    }
  }
}
