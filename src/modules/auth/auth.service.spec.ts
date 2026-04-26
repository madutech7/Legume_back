import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { AuthService } from './auth.service';
import { User, UserRole } from '../users/user.entity';

type MockUserRepository = Pick<Repository<User>, 'findOne' | 'update' | 'create' | 'save'>;
type MockJwtService = Pick<JwtService, 'verifyAsync' | 'signAsync'>;
type MockConfigService = Pick<ConfigService, 'get'>;

describe('AuthService', () => {
  let service: AuthService;
  let userRepo: jest.Mocked<MockUserRepository>;
  let jwtService: jest.Mocked<MockJwtService>;
  let configService: MockConfigService;

  const buildUser = async (overrides: Partial<User> = {}): Promise<User> => {
    const user = Object.assign(new User(), {
      id: 'user-123',
      email: 'test@example.com',
      firstName: 'Test',
      lastName: 'User',
      password: await bcrypt.hash('password123', 4),
      role: UserRole.USER,
      isActive: true,
      orders: [],
      addresses: [],
      carts: [],
      ...overrides,
    });

    return user;
  };

  beforeEach(() => {
    userRepo = {
      findOne: jest.fn(),
      update: jest.fn(),
      create: jest.fn(),
      save: jest.fn(),
    };

    jwtService = {
      verifyAsync: jest.fn(),
      signAsync: jest.fn(),
    };

    configService = {
      get: jest.fn((key: string, defaultValue?: string) => {
        const values: Record<string, string> = {
          JWT_SECRET: 'access-secret',
          JWT_REFRESH_SECRET: 'refresh-secret',
          JWT_EXPIRES_IN: '15m',
          JWT_REFRESH_EXPIRES_IN: '7d',
        };

        return values[key] ?? defaultValue;
      }),
    };

    service = new AuthService(
      userRepo as Repository<User>,
      jwtService as JwtService,
      configService as ConfigService,
    );
  });

  it('refreshes and rotates tokens when the refresh token is valid', async () => {
    const currentRefreshToken = 'refresh-token-current';
    const user = await buildUser({
      refreshToken: await bcrypt.hash(currentRefreshToken, 4),
    });

    jwtService.verifyAsync.mockResolvedValue({ sub: user.id });
    userRepo.findOne.mockResolvedValue(user);
    jwtService.signAsync
      .mockResolvedValueOnce('new-access-token')
      .mockResolvedValueOnce('new-refresh-token');
    userRepo.update.mockResolvedValue({} as never);

    const result = await service.refreshTokens(currentRefreshToken);

    expect(jwtService.verifyAsync).toHaveBeenCalledWith(currentRefreshToken, {
      secret: 'refresh-secret',
    });
    expect(userRepo.findOne).toHaveBeenCalledWith({ where: { id: user.id } });
    expect(result.accessToken).toBe('new-access-token');
    expect(result.refreshToken).toBe('new-refresh-token');
    expect(result.user).toMatchObject({
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
    });
    expect(result.user).not.toHaveProperty('password');
    expect(result.user).not.toHaveProperty('refreshToken');
    expect(userRepo.update).toHaveBeenCalledTimes(1);

    const [, updatePayload] = userRepo.update.mock.calls[0];
    await expect(
      bcrypt.compare('new-refresh-token', updatePayload.refreshToken as string)
    ).resolves.toBe(true);
  });

  it('rejects refresh when the JWT itself is invalid', async () => {
    jwtService.verifyAsync.mockRejectedValue(new Error('invalid token'));

    await expect(service.refreshTokens('bad-token')).rejects.toBeInstanceOf(UnauthorizedException);
    expect(userRepo.findOne).not.toHaveBeenCalled();
  });

  it('rejects refresh when the stored token hash does not match', async () => {
    const user = await buildUser({
      refreshToken: await bcrypt.hash('another-refresh-token', 4),
    });

    jwtService.verifyAsync.mockResolvedValue({ sub: user.id });
    userRepo.findOne.mockResolvedValue(user);

    await expect(service.refreshTokens('refresh-token-current')).rejects.toBeInstanceOf(UnauthorizedException);
    expect(jwtService.signAsync).not.toHaveBeenCalled();
    expect(userRepo.update).not.toHaveBeenCalled();
  });

  it('clears the stored refresh token on logout', async () => {
    userRepo.update.mockResolvedValue({} as never);

    await service.logout('user-123');

    expect(userRepo.update).toHaveBeenCalledWith('user-123', {
      refreshToken: undefined,
    });
  });
});
