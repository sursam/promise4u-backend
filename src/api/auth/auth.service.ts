import { Injectable, NotFoundException, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { AuthLoginDto } from './dto/auth-login.dto';
import { PrismaService } from '../../../prisma/prisma.service';
import * as bcrypt from 'bcrypt';
import { JwtService } from '@nestjs/jwt';
import * as Express from 'express';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { ResetPinDto } from './dto/reset-pin.dto';
import { RegisterDto } from './dto/register.dto';
import { Prisma } from '@prisma/client';
import { CreatePinDto } from './dto/create-pin.dto';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class AuthService {
  constructor(private jwtService: JwtService, private prisma: PrismaService, private configService: ConfigService) {}

  private formatEmployeeId(prefix: string, count: number) {
    return `${prefix.toLowerCase()}${count.toString().padStart(4, '0')}`;
  }

  private async generateEmployeeId() {
    let userCount = await this.prisma.user.count({
      where: {
        deletedAt: null,
        NOT: {
          roles: {
            some: {
              role: {
                name: 'Client',
              },
            },
          },
        },
      },
    });
    let employeeId = this.formatEmployeeId('emp', userCount);

    while (await this.prisma.user.findFirst({ where: { employeeId }, select: { id: true } })) {
      userCount += 1;
      employeeId = this.formatEmployeeId('emp', userCount);
    }

    return employeeId;
  }

  async generateToken(user: any) {
    const payload = { id: user.id, uuid: user.uuid, email: user.email, name: user.name };
    return { accessToken: this.jwtService.sign(payload) };
  }

  async authLogin(dto: AuthLoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
      include: {
        profile: {
          select: {
            gender: true,
          },
        },
      },
    });
    // Ensure user exist
    if (!user) {
      throw new NotFoundException('User not found');
    }

    // console.log(user);
    if (dto.password && user.password && !(await bcrypt.compare(dto.password, user.password))) {
      throw new UnauthorizedException('Invalid credentials');
    }
    const token = await this.generateToken(user);
    let hasPin = user.pin ? true : false;
    await this.prisma.user.update({
      where: { id: user.id },
      data: { accessToken: token.accessToken, updatedAt: new Date() },
    });
    return { message: 'Authentication successful', isEmailVerified: user.isEmailVerified, hasPin, setupComplete: user.setupComplete, currentStep: user.currentStep, token, status: 200 };
  }

  async sendOtp(req: Express.Request) {
    const { email } = req.body;
    const user = await this.prisma.user.findUnique({
      where: { email },
    });
    if (!user) {
      throw new NotFoundException('User not found');
    }
    const otp = Math.floor(1000 + Math.random() * 9000).toString();
    const otpExpiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
    await this.prisma.user.update({
      where: { email },
      data: { otp, otpExpiresAt, updatedAt: new Date() },
    });

    return { message: 'OTP successfully sent', otp, status: 200 };
  }

  async verifyOtp(req: Express.Request) {
    const { email, otp } = req.body;
    const user = await this.prisma.user.findUnique({
      where: { email },
    });
    if (!user || user.otp !== otp.toString()) {
      throw new NotFoundException("OTP doesn't match");
    }
    if (!user.otpExpiresAt || user.otpExpiresAt < new Date()) {
      throw new BadRequestException('OTP has expired');
    }
    if(!user.isEmailVerified){
      await this.prisma.user.update({
        where: { email },
        data: { isEmailVerified: true, emailVerifiedAt: new Date() },
      });
    }    
    return { message: 'OTP matched successfully', status: 200 };
  }

  async resetPassword(dto: ResetPasswordDto) {
    const { email, otp, password } = dto;

    const user = await this.prisma.user.findUnique({ where: { email } });

    if (!user) throw new NotFoundException('User not found');

    if (!user.otp) {
      throw new BadRequestException("OTP has expired");
    }
    if (user.otp !== otp.toString()) {
      throw new NotFoundException("OTP doesn't match");
    }
    if (!user.otpExpiresAt || user.otpExpiresAt < new Date()) {
      throw new BadRequestException('OTP has expired');
    }

    // Hash the new password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Update user's password
    await this.prisma.user.update({
      where: { email },
      data: { password: hashedPassword, otp: null, otpExpiresAt: null, updatedAt: new Date() },
    });

    return { message: 'Password updated successfully', status: 200 };
  }

  async resetPin(dto: ResetPinDto) {
    const { email, otp, pin } = dto;

    const user = await this.prisma.user.findUnique({ where: { email } });

    if (!user) throw new NotFoundException('User not found');

    if (!user.otp) {
      throw new BadRequestException("OTP has expired");
    }
    if (user.otp !== otp.toString()) {
      throw new NotFoundException("OTP doesn't match");
    }
    if (!user.otpExpiresAt || user.otpExpiresAt < new Date()) {
      throw new BadRequestException('OTP has expired');
    }

    await this.prisma.user.update({
      where: { email },
      data: { pin, otp: null, otpExpiresAt: null, updatedAt: new Date() },
    });

    return { message: 'Pin updated successfully', status: 200 };
  }

  async signup(dto: RegisterDto) {
    const { name, email, password, deviceId } = dto;
    try {
      const existingUser = await this.prisma.user.findUnique({
        where: { email: email },
      });

      if (existingUser) {
        throw new BadRequestException('Email has already taken');      
      }

      const hashedPassword = await bcrypt.hash(password, 10);
      const otp = Math.floor(1000 + Math.random() * 9000).toString();
      const otpExpiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
      const user = await this.prisma.user.create({
        data: {
          name,
          email,
          password: hashedPassword,
          otp, 
          otpExpiresAt
        },
      });
      if (!user) {
        throw new BadRequestException('Something went wrong. Try again later.');      
      }
      await this.prisma.user.update({
        where: { id: user.id },
        data: { employeeId: await this.generateEmployeeId() },
      });
      const token = await this.generateToken(user);
      await this.prisma.user.update({
        where: { email },
        data: { accessToken: token.accessToken, updatedAt: new Date() },
      });

      await this.prisma.profile.create({
        data: {
          userId: user.id
        },
      });

      await this.prisma.userDevice.create({
        data: {
          userId: user.id,
          deviceId: deviceId
        },
      });
      
      return { message: 'Registration successful. Please verify your email using the OTP sent to you.', otp, token, status: 200 };
    }
    catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        console.log(error);
        throw new BadRequestException('Email already exists');
      }
      throw error;
    }    
  }

  async createPin(dto: CreatePinDto, req: Request) {
    const { pin } = dto;

    // const user = await this.prisma.user.findUnique({ where: { email } });

    const token = req.headers['authorization']?.split(' ')[1];
    const user = this.jwtService.verify(token, {
      secret: this.configService.get<string>('JWT_SECRET'),
    });

    if (!user) throw new NotFoundException('User not found');

    await this.prisma.user.update({
      where: { email: user.email },
      data: { pin, updatedAt: new Date() },
    });

    return { message: 'Pin created successfully', status: 200 };
  }

  async pinLogin(dto: CreatePinDto, req: Request) {
    const { pin } = dto;
    const accessToken = req.headers['authorization']?.split(' ')[1];
    if (!accessToken) throw new NotFoundException('Unauthorize access');
    const user = await this.prisma.user.findFirst({
      where: { accessToken, pin },
      include: {
        profile: {
          select: {
            gender: true,
          },
        },
      },
    });
    if (!user) {
      throw new NotFoundException('Pin does not match');
    }
    return { message: 'Authentication Successful', isEmailVerified: user.isEmailVerified, setupComplete: user.setupComplete, currentStep: user.currentStep, status: 200 };
  }
  
}
