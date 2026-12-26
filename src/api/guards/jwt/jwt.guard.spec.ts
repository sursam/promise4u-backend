import { JwtApiGuard } from './jwt.guard';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';

describe('JwtApiGuard', () => {
  let jwtApiGuard: JwtApiGuard;
  let jwtService: JwtService;
  let configService: ConfigService;

  beforeEach(() => {
    // 1. Create mock implementations of the services
    jwtService = {
      verifyAsync: jest.fn(),
    } as any; // Using 'as any' to mock only required methods

    configService = {
      get: jest.fn(),
    } as any;

    // 2. Pass the mocks into the constructor
    jwtApiGuard = new JwtApiGuard(jwtService, configService);
  });

  it('should be defined', () => {
    expect(jwtApiGuard).toBeDefined();
  });
});
