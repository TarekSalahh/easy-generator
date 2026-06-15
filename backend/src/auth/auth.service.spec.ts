import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import * as bcrypt from 'bcrypt';
import { UsersService } from '../users/users.service';
import { AuthService } from './auth.service';

const mockUsersService = {
  create: jest.fn(),
  findByEmail: jest.fn(),
  findById: jest.fn(),
};

const mockJwtService = {
  sign: jest.fn().mockReturnValue('mock.jwt.token'),
};

describe('AuthService', () => {
  let service: AuthService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsersService, useValue: mockUsersService },
        { provide: JwtService, useValue: mockJwtService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
    jest.clearAllMocks();
  });

  describe('signUp', () => {
    it('should create a user and return an access token', async () => {
      const mockUser = {
        id: 'user-id-1',
        email: 'test@example.com',
        name: 'Test User',
      };
      mockUsersService.create.mockResolvedValue(mockUser);

      const result = await service.signUp({
        email: 'test@example.com',
        name: 'Test User',
        password: 'P@ssw0rd!',
      });

      expect(result.accessToken).toBe('mock.jwt.token');
      expect(result.user.email).toBe('test@example.com');
      expect(result.user.name).toBe('Test User');
    });

    it('should propagate ConflictException from UsersService', async () => {
      mockUsersService.create.mockRejectedValue(
        new ConflictException('An account with this email already exists'),
      );

      await expect(
        service.signUp({
          email: 'existing@example.com',
          name: 'Test User',
          password: 'P@ssw0rd!',
        }),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('signIn', () => {
    it('should return an access token for valid credentials', async () => {
      const hashedPassword = await bcrypt.hash('P@ssw0rd!', 12);
      const mockUser = {
        id: 'user-id-1',
        email: 'test@example.com',
        name: 'Test User',
        password: hashedPassword,
      };
      mockUsersService.findByEmail.mockResolvedValue(mockUser);

      const result = await service.signIn('test@example.com', 'P@ssw0rd!');

      expect(result.accessToken).toBe('mock.jwt.token');
      expect(result.user.email).toBe('test@example.com');
    });

    it('should throw UnauthorizedException for invalid password', async () => {
      const hashedPassword = await bcrypt.hash('P@ssw0rd!', 12);
      mockUsersService.findByEmail.mockResolvedValue({
        id: 'user-id-1',
        email: 'test@example.com',
        password: hashedPassword,
      });

      await expect(
        service.signIn('test@example.com', 'WrongPassword!'),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException when user does not exist', async () => {
      mockUsersService.findByEmail.mockResolvedValue(null);

      await expect(
        service.signIn('nonexistent@example.com', 'P@ssw0rd!'),
      ).rejects.toThrow(UnauthorizedException);
    });
  });
});
