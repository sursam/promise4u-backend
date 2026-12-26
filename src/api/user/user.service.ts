import { Injectable, BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { PrismaService } from '../../../prisma/prisma.service';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { Prisma } from '@prisma/client';

@Injectable()
export class UserService {
  constructor(private jwtService: JwtService, private prisma: PrismaService, private configService: ConfigService) {}

  async fetchProfile(req: Request) {
    const token = req.headers['authorization']?.split(' ')[1];
    const user = this.jwtService.verify(token, {
      secret: this.configService.get<string>('JWT_SECRET'),
    });

    if (!user) throw new NotFoundException('User not found');
    const userProfile = await this.prisma.user.findUnique({
      where: { uuid: user.uuid },
      select: { id: true, uuid: true, name: true, email: true, phone: true, status: true, createdAt:true,
        profile: {
          select: {
            gender: true,
            location: true,
            isLocationVerified: true,
            occupation: true,
            education: true,
            height: true,
            religion: true,
            dob: true,
            latitude: true,
            longitude: true,
          },
        },
        photos: true
      }
    });
    // Ensure user exist
    if (!userProfile) {
      throw new NotFoundException('Profile not found');
    }
    return { message: 'Profile fetched successful', user: userProfile, status: 200 };
  }

  async updateProfile(updateProfileDto: UpdateProfileDto, req: Request) {
    try {
      const token = req.headers['authorization']?.split(' ')[1];
      const user = this.jwtService.verify(token, {
        secret: this.configService.get<string>('JWT_SECRET'),
      });
      if (!user) {
        throw new BadRequestException('Unauthorize access');      
      }
      let payloadUser = {};
      let payloadProfile = {};
      Object.keys(updateProfileDto).forEach((key) => {
        if(key){
          let value = updateProfileDto[key as keyof UpdateProfileDto];
          // console.log(`Property: ${key}, Value: ${value}`);

          switch(key){
            case 'name':
            case 'currentStep':
            case 'setupComplete':
              payloadUser[key] = value;
              break;
            case 'dob':
              if (value && (typeof value === 'string' || typeof value === 'number' || value instanceof Date)) {
                let dobValue = new Date(value);
                payloadProfile[key] = dobValue;
              }
              break;
            default:
              payloadProfile[key] = value;
          }
        }
      });

      if(Object.keys(payloadUser).length){
        await this.prisma.user.update({
          where: { id: user.id },
          data: payloadUser,
        });
      }
      if(Object.keys(payloadProfile).length){
        await this.prisma.profile.update({
          where: { userId: user.id },
          data: payloadProfile,
        });
      }      
      
      return { message: 'Profile updated successfully', status: 200 };
    }
    catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new BadRequestException('Profile updation failed');
      }
      throw error;
    }    
  }
  async deleteUser(id: string) {
    return this.prisma.user.delete({
      where: { id: Number(id) },
    });
  }

  async uploadProfileImages(
    req: Request,
    files: Express.Multer.File[],
    isEdit: boolean
  ) {
    const token = req.headers['authorization']?.split(' ')[1];
    const user = this.jwtService.verify(token, {
      secret: this.configService.get<string>('JWT_SECRET'),
    });
    if (!user) {
      throw new BadRequestException('Unauthorize access');      
    }
    const userId = BigInt(user.id);
    const images = await Promise.all(
      files.map(async (file, index) => {
        return this.prisma.userPhoto.create({
          data: {
            userId,
            image: `/uploads/profile-images/${file.filename}`,
            isPrimary: !isEdit && index === 0,
          },
        });
      }),
    );

    return {
      success: true,
      images,
    };
  }

  async setPrimaryImage(
    userId: number,
    imageId: number,
  ) {
    await this.prisma.userPhoto.updateMany({
      where: {
        userId,
      },
      data: {
        isPrimary: false,
      },
    });

    await this.prisma.userPhoto.update({
      where: {
        id: imageId,
      },
      data: {
        isPrimary: true,
      },
    });

    return {
      success: true,
      message: 'Primary image updated',
    };
  }

  async fetchProfileImages(req: Request) {
    try{
      const token = req.headers['authorization']?.split(' ')[1];
      const user = this.jwtService.verify(token, {
        secret: this.configService.get<string>('JWT_SECRET'),
      });
      if (!user) {
        throw new BadRequestException('Unauthorize access');      
      }
      const userPhotos = await this.prisma.userPhoto.findMany({
        where: {userId: user.id}
      });
      return {
        status: 200,
        data: { userPhotos }
      };
    } catch (error) {
      console.log('error', error);
      throw error;
    }
  }

}
