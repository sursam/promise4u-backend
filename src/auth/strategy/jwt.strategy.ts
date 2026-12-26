import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { AuthService } from '../auth.service';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private readonly authService: AuthService,
    private readonly configService: ConfigService,
  ) {
    const secretKey: string = configService.get<string>('JWT_SECRET') || process.env.JWT_SECRET || "";
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      secretOrKey: secretKey,
    });
  }

  async validate(payload: any) {
    // console.log('payload', payload)
    const user = await this.authService.findByUuid(payload.uuid); // Check if user exists in DB
    if (!user) {
      throw new UnauthorizedException();
    }
    // The returned value is attached to the request object as `req.user`
    return user;
    // return { userId: payload.sub, email: payload.email };
  }
}
