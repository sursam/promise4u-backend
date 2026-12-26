import { JwtService } from '@nestjs/jwt';
import { AuthService } from './auth.service';

describe('Permission-independent authentication tokens', () => {
  const user = { id: 123n, uuid: 'test-user-uuid', name: 'Admin' };
  const jwt = new JwtService({ secret: 'test-only-signing-secret', signOptions: { expiresIn: '1h' } });
  const permissions = Array.from({ length: 2000 }, (_, index) => ({ permission: { action: 'view', subject: `resource-${index}` } }));
  const db = {
    userRole: { findMany: jest.fn(async () => [{ role: { name: 'Admin', permissions } }]) },
    user: { findUnique: jest.fn(async () => user), update: jest.fn(async () => user) },
  };
  const auth = new AuthService(db as any, jwt);

  it('keeps tokens small for roles with thousands of permissions', async () => {
    const { accessToken } = await auth.generateToken(user);
    const payload = jwt.verify(accessToken);
    expect(payload).toMatchObject({ id: '123', uuid: user.uuid, authVersion: 2 });
    expect(payload.permissions).toBeUndefined();
    expect(payload.roles).toBeUndefined();
    expect(accessToken.length).toBeLessThan(600);
    expect(db.userRole.findMany).not.toHaveBeenCalled();
    const profile = await auth.getUserAccessProfile(user.id);
    expect(profile.permissions).toHaveLength(2000);
    expect(profile.roleSlug).toBe('admin');
    expect(db.userRole.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { userId: user.id, role: { isActive: true } } }));
  });
  it('refreshes old permission-heavy tokens into compact tokens and rejects forged signatures', async () => {
    const oldToken = jwt.sign({ id: '123', uuid: user.uuid, permissions: permissions.map(p => p.permission.subject) }, { expiresIn: -1 });
    const refreshed = await auth.refreshToken({ headers: { authorization: `Bearer ${oldToken}` } } as any);
    expect(refreshed.token.length).toBeLessThan(600);
    expect(jwt.verify(refreshed.token).permissions).toBeUndefined();
    const forged = new JwtService({ secret: 'wrong-secret' }).sign({ id: '123', uuid: user.uuid });
    await expect(auth.refreshToken({ headers: { authorization: `Bearer ${forged}` } } as any)).rejects.toThrow('Invalid access token');
  });
});
