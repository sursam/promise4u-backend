import { canonicalPermissionKey, menuSubject } from '../menu/menu-actions';
import { Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AuthDto } from './dto/auth.dto';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import type { Request, Response } from 'express';

@Injectable()
export class AuthService {
  constructor(private prisma: PrismaService, private jwtService: JwtService) { }

  async signin(dto: AuthDto, req: Request, res: Response) {
    // console.log(dto);
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });
    // console.log(user);
    // Capture IP & User-Agent
    //    const ip = req.ip || req.headers['x-forwarded-for'] || 'Unknown';
    const ip = (req.headers['x-forwarded-for'] as string) || req.ip || 'Unknown';
    const userAgent = req.headers['user-agent'] || 'Unknown';

    // Ensure user exist
    if (!user) {
      this.logAuthActivity(dto.email, 'failed', ip, userAgent, "User not exist");
      // throw new NotFoundException('User not found');
      // return { message: 'User does not found', status: 403 };
      return res.status(403).json({
        status: 403,
        message: "User does not found",
        data: null
      });
    }

    // console.log(user);
    if (!(await bcrypt.compare(dto.password, user.password))) {
      this.logAuthActivity(dto.email, 'failed', ip, userAgent, "Password is invalid")
      // throw new UnauthorizedException('Invalid credentials');
      // return { message: "Password doesn't match", status: 401 };
      return res.status(401).json({
        status: 401,
        message: "Password doesn't match",
        data: null
      });
    }
    if(user){
      const token = await this.generateToken(user);
      await this.prisma.user.update({
        where: { id: user.id },
        data: { accessToken: token.accessToken },
        // data: { accessToken: token.accessToken, lastLoginAt: new Date() },
      });

      this.logAuthActivity(dto.email, 'success', ip, userAgent, "User logged in", user.id);

      // return { message: 'Successfully logged in', token: token, user: user, status: 200 };
      return res.status(200).json({
        status: 200,
        message: "Successfully logged in",
        data: {
          token: token, 
          user: user
        }
      });
    }
  }

  private async logAuthActivity(email: string, status: string, ip: string, userAgent: string, comments: string, userId?: bigint) {
    await this.prisma.authLog.create({
      data: {
        userId,
        userEmail: email,
        status,
        ip,
        userAgent,
        comments
      },
    });
  }

  async generateToken(user: any) {
    // Identity only: permissions are fetched after authentication, never sent
    // in cookies or Authorization headers where proxy size limits apply.
    const payload = { id: user.id.toString(), uuid: user.uuid, authVersion: 2 };
    // console.log(payload);
    return { accessToken: this.jwtService.sign(payload) };
  }

  private slugify(value: string) {
    return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  }

  async getUserAccessProfile(userId: bigint) {
    const userRoles = await this.prisma.userRole.findMany({
      where: { userId, role: { isActive: true } },
      include: {
        role: {
          include: {
            permissions: {
              include: { permission: true },
            },
          },
        },
      },
    });
    const roles = userRoles.map((item) => item.role.name);
    const permissions = Array.from(new Set(userRoles.flatMap((item) => (
      item.role.permissions.map((rolePermission) => canonicalPermissionKey(`${rolePermission.permission.action}:${rolePermission.permission.subject}`))
    ))));
    const primaryRole = roles[0] || '';

    return {
      roles,
      roleSlug: primaryRole ? this.slugify(primaryRole) : '',
      permissions,
    };
  }

  async findByUuid(uuid: string) {
    const user = await this.prisma.user.findUnique({ where: { uuid } });
    if (!user) throw new NotFoundException('User does not found');

    return user;
  }
  
  async fetchMenus(user?: any) {
    try {
      const accessProfile = user?.id ? await this.getUserAccessProfile(user.id) : { roleSlug: '', permissions: [] };
      const data = {
          menus: await this.getMenuItems(null, accessProfile)
      };
      // console.log('menuItems', data);
      return {
          status: 200,
          data,
      };
        
    } catch (error) {
      throw error;
    }
  }
  private canViewMenu(menu: any, accessProfile: { roleSlug: string; permissions: string[] }) {
    if (accessProfile.roleSlug === 'super-admin') {
      return true;
    }

    const menuSubjectMap: Record<string, string> = {
      'client-projects': 'projects',
    };
    const subject = menuSubject(menuSubjectMap[menu.slug] || menu.slug);

    return accessProfile.permissions.includes(`view:${subject}`) || accessProfile.permissions.includes(`view:${menu.slug}`);
  }

  async forgotPassword(body: any) {
    const email = String(body?.email || '').trim();

    if (!email) {
      throw new BadRequestException('Email is required');
    }

    const user = await this.prisma.user.findFirst({
      where: { email, deletedAt: null },
      select: { id: true, uuid: true, email: true, otp: true, otpExpiresAt: true },
    });

    if (!user) {
      return { status: false, message: 'User not found' };
    }

    if (!body?.otp && !body?.password && !body?.newPassword) {
      const otp = Math.floor(1000 + Math.random() * 9000).toString();
      const otpExpiresAt = new Date(Date.now() + 10 * 60 * 1000);

      await this.prisma.user.update({
        where: { id: user.id },
        data: { otp, otpExpiresAt, updatedAt: new Date() },
      });

      return {
        status: true,
        message: 'OTP successfully sent',
        otp,
      };
    }

    if (body?.otp && !body?.password && !body?.newPassword) {
      const otp = String(body.otp || '').trim();

      if (!user.otp || user.otp !== otp) {
        return { status: false, message: "OTP doesn't match" };
      }

      if (!user.otpExpiresAt || user.otpExpiresAt < new Date()) {
        return { status: false, message: 'OTP has expired' };
      }

      return {
        status: true,
        message: 'OTP matched successfully',
        uuid: user.uuid,
      };
    }

    const password = String(body?.password || body?.newPassword || '').trim();
    const confirmPassword = String(body?.confirm_password || body?.confirmPassword || '').trim();
    const otp = String(body?.otp || '').trim();
    const passwordRule = /^(?=.*[A-Za-z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;

    if (body?.uuid && body.uuid !== user.uuid) {
      return { status: false, message: 'Invalid reset request' };
    }

    if (!user.otp || user.otp !== otp) {
      return { status: false, message: "OTP doesn't match" };
    }

    if (!user.otpExpiresAt || user.otpExpiresAt < new Date()) {
      return { status: false, message: 'OTP has expired' };
    }

    if (!password || !confirmPassword) {
      return { status: false, message: 'Password and confirm password are required' };
    }

    if (password !== confirmPassword) {
      return { status: false, message: "Confirm password doesn't match" };
    }

    if (!passwordRule.test(password)) {
      return { status: false, message: 'Password must be at least 8 characters and include letters, numbers, and 1 special character' };
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        password: hashedPassword,
        otp: null,
        otpExpiresAt: null,
        updatedAt: new Date(),
      },
    });

    return {
      status: true,
      message: 'Password updated successfully',
    };
  }

  async getMenuDetails(link: string, user?: any) {
    const normalizedLink = link.startsWith('/') ? link : `/${link}`;
    const linkWithoutTrailingSlash = normalizedLink.replace(/\/+$/, '');
    const linkWithTrailingSlash = `${linkWithoutTrailingSlash}/`;
    const menu = await this.prisma.menu.findFirst({
      where: {
        OR: [
          { link: normalizedLink },
          { link: linkWithoutTrailingSlash },
          { link: linkWithTrailingSlash },
        ],
      },
      select: {
        id: true,
        uuid: true,
        name: true,
        slug: true,
        parentId: true,
        icon: true,
        isActive: true,
        display: true,
        link: true,
        order: true,
      },
    });

    if (!menu) {
      return {
        status: 200,
        data: null,
      };
    }

    const accessProfile = user?.id ? await this.getUserAccessProfile(user.id) : { roleSlug: '', permissions: [] };

    if (!this.canViewMenu(menu, accessProfile)) {
      return {
        status: 403,
        data: null,
        message: 'Access denied',
      };
    }

    return {
      status: 200,
      data: menu,
    };
  }

  async getMenuItems(parentId: bigint | null | undefined, accessProfile: { roleSlug: string; permissions: string[] }) {
    let queryConditions = {
        select: { id: true, uuid: true, name: true, slug: true, parentId: true, icon: true, isActive: true, display: true, link: true, order:true },
        where: {
            parentId,
            isActive: true,
            display: true,
        },
        orderBy: {
            order: 'asc' as const,
        },
        // raw: true
    };
    const menuItems = await this.prisma.menu.findMany(queryConditions);
    // console.log('menuItems', menuItems);
    
    // let menuItemsJson = JSON.parse(JSON.stringify(menuItems));
    if(menuItems.length){
        const filteredMenuItems:any[] = [];
        for (let i = 0; i < menuItems.length; i++) {
            var menuItem = menuItems[i];
            let menuId:bigint = menuItem.id;
            menuItem['menus'] = await this.getMenuItems(menuId, accessProfile);
            if (menuItem['menus']?.length || this.canViewMenu(menuItem, accessProfile)) {
              filteredMenuItems.push(menuItem);
            }
        }
        return filteredMenuItems;
    }
    return menuItems;
  }
  async refreshToken(req: Request) {
    const token = ((req.headers.authorization as string) || '').replace(/^Bearer\s+/i, '');
    let decoded: any;
    try {
      // Permit expiry for the existing refresh flow, but always verify the signature.
      decoded = this.jwtService.verify(token, { ignoreExpiration: true });
    } catch { throw new UnauthorizedException('Invalid access token'); }
    if (!decoded.uuid) throw new UnauthorizedException('Invalid access token');
    const user = await this.findByUuid(decoded.uuid);
    const { accessToken } = await this.generateToken(user);
    await this.prisma.user.update({ where: { uuid: user.uuid }, data: { accessToken } });
    return { token: accessToken };
  }
}
