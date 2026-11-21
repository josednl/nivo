import { Test } from '@nestjs/testing';
import { DatabaseModule, db } from '#common/database/index.js';
import { AuthModule, user } from '#modules/auth/index.js';
import { UsersModule, GetProfileService, UpdateProfileService } from '#modules/users/index.js';
import { eq } from 'drizzle-orm';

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
});
