import { Test } from '@nestjs/testing';
import { DatabaseModule, db } from '#common/database/index.js';
import { AuthModule, user } from '#modules/auth/index.js';
import { UsersModule, GetProfileService, UpdateProfileService } from '#modules/users/index.js';
import { sql, eq } from 'drizzle-orm';

describe('profiles integration', () => {
  let getProfile: GetProfileService;
  let updateProfile: UpdateProfileService;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [DatabaseModule, AuthModule, UsersModule],
    }).compile();
    getProfile = moduleRef.get(GetProfileService);
    updateProfile = moduleRef.get(UpdateProfileService);
  });

  beforeEach(async () => {
    await db.delete(user);
  });

  it('cascades profile deletion when the user is deleted', async () => {
    const viewer = { id: 'user-1', name: 'Ada' };
    // seed a user row so the foreign key holds
    await db.insert(user).values({ id: viewer.id, name: viewer.name, email: 'ada@example.com' });
    await updateProfile.update(viewer, { displayName: 'Ada', handle: 'ada' });

    await db.delete(user).where(eq(user.id, viewer.id));

    await expect(getProfile.get('ada')).rejects.toThrow();
  });

  it('upserts a profile on repeated updates', async () => {
    const viewer = { id: 'user-2', name: 'Ada' };
    await db.insert(user).values({ id: viewer.id, name: viewer.name, email: 'ada2@example.com' });

    await updateProfile.update(viewer, { displayName: 'Ada', handle: 'ada2' });
    const updated = await updateProfile.update(viewer, { bio: 'hi' });

    expect(updated.bio).toBe('hi');
    expect(updated.handle).toBe('ada2');

    const read = await getProfile.get('ada2');
    expect(read.bio).toBe('hi');
  });

  it('rejects a duplicate handle at the database level', async () => {
    await db.insert(user).values([
      { id: 'user-3', name: 'Ada', email: 'ada3@example.com' },
      { id: 'user-4', name: 'Bob', email: 'bob3@example.com' },
    ]);

    await db.execute(sql`
      INSERT INTO "user_profiles" ("user_id", "display_name", "handle")
      VALUES ('user-3', 'Ada', 'shared')
    `);

    await expect(
      db.execute(sql`
        INSERT INTO "user_profiles" ("user_id", "display_name", "handle")
        VALUES ('user-4', 'Bob', 'shared')
      `),
    ).rejects.toSatisfy((error: unknown) => {
      const code =
        (error as { code?: string })?.code ?? (error as { cause?: { code?: string } })?.cause?.code;
      return code === '23505';
    });
  });
});
