import { ApiKeyGuard } from './api-key.guard';
import { ConfigService } from '@nestjs/config';

describe('ApiKeyGuard', () => {
  it('should be defined', () => {
    const mockConfig = {} as ConfigService; 
    expect(new ApiKeyGuard(mockConfig)).toBeDefined();
  });
});