import { Injectable, CanActivate, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class JwtApiGuard implements CanActivate {
  constructor(private jwtService: JwtService, private configService: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const authHeader = request.headers['authorization'];
    const apiKey = request.headers['x-api-key'];
    const apiSecret = request.headers['x-api-secret'];

    if (!authHeader) throw new UnauthorizedException('Unauthorized Access');

    if (!apiKey || !apiSecret) throw new UnauthorizedException('Missing API Key or Secret');

    const token = authHeader.split(' ')[1];

    try {
      const decoded = this.jwtService.verify(token, {
        secret: this.configService.get<string>('JWT_SECRET'),
      });

      if (apiKey !== this.configService.get<string>('ECLICK_API_KEY') || apiSecret !== this.configService.get<string>('ECLICK_API_SECRET')) {
        throw new UnauthorizedException('Invalid API Credentials');
      }
      // console.log('decoded', decoded);
      request.user = decoded;
      return true;
    } catch {
      throw new UnauthorizedException('Unauthorized Access');
    }
  }
}