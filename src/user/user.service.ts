import { BadRequestException, Injectable } from '@nestjs/common';
import { UserDto } from './dto/user.dto';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateUserDto } from './dto/create-user.dto';
import { Prisma } from '@prisma/client';
import * as bcrypt from 'bcrypt';
// const { Op } = require("sequelize");

@Injectable()
export class UserService {
  constructor(private prisma: PrismaService) { }

  async roleOptions() {
    const roles = await this.prisma.role.findMany({
      where: {
        name: {
          not: 'Super Admin',
        },
      },
      select: {
        name: true,
      },
      orderBy: {
        name: 'asc',
      },
    });

    return {
      status: 200,
      roles: roles.map((role) => role.name),
    };
  }

  private formatEmployeeId(prefix: string, count: number) {
    return `${prefix.toLowerCase()}${count.toString().padStart(4, '0')}`;
  }

  private async generateEmployeeId(tx: any, role: { name: string; rolePrefix?: string | null }) {
    const isClient = role.name === 'Client';
    const prefix = isClient ? role.rolePrefix || 'cli' : 'emp';
    const countWhere = isClient
      ? {
          deletedAt: null,
          roles: {
            some: {
              role: {
                name: 'Client',
              },
            },
          },
        }
      : {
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
        };
    let roleUserCount = await tx.user.count({
      where: countWhere,
    });
    let employeeId = this.formatEmployeeId(prefix, roleUserCount);

    while (await tx.user.findFirst({ where: { employeeId }, select: { id: true } })) {
      roleUserCount += 1;
      employeeId = this.formatEmployeeId(prefix, roleUserCount);
    }

    return employeeId;
  }

  async alterUser(createUserDto: CreateUserDto, photo?: Express.Multer.File) {
    const {
      id,
      name: submittedName,
      firstName,
      lastName,
      businessName,
      designation,
      preferredContactMethod,
      email,
      phone,
      roleName,
      password,
      confirmPassword,
    } = createUserDto;
    const status = Number(createUserDto.status ?? 1);
    const userId = id ? BigInt(id) : null;

    if (!userId && (!password || !confirmPassword)) {
      throw new BadRequestException('Password and confirm password are required');
    }

    if ((password || confirmPassword) && password !== confirmPassword) {
      throw new BadRequestException("Confirm password doesn't match");
    }

    const role = await this.prisma.role.findUnique({
      where: { name: roleName },
    });

    if (!role) {
      throw new BadRequestException('Selected role does not exist');
    }

    const hashedPassword = password ? await bcrypt.hash(password, 10) : null;
    const name = (submittedName || `${firstName || ''} ${lastName || ''}`).trim();
    const derivedFirstName = firstName || name;
    const derivedLastName = lastName || null;

    try {
      const user = userId
        ? await this.prisma.$transaction(async (tx) => {
            const existingUser = await tx.user.findFirst({
              where: {
                id: userId,
                deletedAt: null,
              },
              select: { id: true },
            });

            if (!existingUser) {
              throw new BadRequestException('User not found');
            }

            if (photo) {
              await tx.userPhoto.updateMany({
                where: { userId },
                data: { isPrimary: false },
              });
            }

            await tx.userRole.deleteMany({
              where: { userId },
            });

            return tx.user.update({
              where: { id: userId },
              data: {
                firstName: derivedFirstName,
                lastName: derivedLastName,
                businessName,
                designation,
                preferredContactMethod,
                name,
                email,
                phone,
                status,
                ...(hashedPassword ? { password: hashedPassword } : {}),
                roles: {
                  create: {
                    roleId: role.id,
                  },
                },
                ...(photo
                  ? {
                      photos: {
                        create: {
                          image: `/uploads/profile-images/${photo.filename}`,
                          isPrimary: true,
                        },
                      },
                    }
                  : {}),
              },
              select: {
                id: true,
                uuid: true,
                employeeId: true,
                firstName: true,
                lastName: true,
                businessName: true,
                designation: true,
                preferredContactMethod: true,
                name: true,
                email: true,
                phone: true,
                status: true,
                isEmailVerified: true,
                isMobileVerified: true,
                emailVerifiedAt: true,
                mobileVerifiedAt: true,
                setupComplete: true,
                lastLoginAt: true,
                createdAt: true,
                updatedAt: true,
                roles: {
                  select: {
                    role: {
                      select: {
                        name: true,
                      },
                    },
                  },
                },
                photos: {
                  where: { isPrimary: true },
                  take: 1,
                  select: {
                    image: true,
                  },
                },
              },
            });
          })
        : await this.prisma.$transaction(async (tx) => {
            const createdUser = await tx.user.create({
              data: {
                firstName: derivedFirstName,
                lastName: derivedLastName,
                businessName,
                designation,
                preferredContactMethod,
                name,
                email,
                phone,
                password: hashedPassword!,
                status,
                isEmailVerified: true,
                emailVerifiedAt: new Date(),
                setupComplete: true,
                profile: {
                  create: {},
                },
                roles: {
                  create: {
                    roleId: role.id,
                  },
                },
                ...(photo
                  ? {
                      photos: {
                        create: {
                          image: `/uploads/profile-images/${photo.filename}`,
                          isPrimary: true,
                        },
                      },
                    }
                  : {}),
              },
              select: {
                id: true,
              },
            });

            return tx.user.update({
              where: { id: createdUser.id },
              data: {
                employeeId: await this.generateEmployeeId(tx, role),
              },
              select: {
                id: true,
                uuid: true,
                employeeId: true,
                firstName: true,
                lastName: true,
                businessName: true,
                designation: true,
                preferredContactMethod: true,
                name: true,
                email: true,
                phone: true,
                status: true,
                isEmailVerified: true,
                isMobileVerified: true,
                emailVerifiedAt: true,
                mobileVerifiedAt: true,
                setupComplete: true,
                lastLoginAt: true,
                createdAt: true,
                updatedAt: true,
                roles: {
                  select: {
                    role: {
                      select: {
                        name: true,
                      },
                    },
                  },
                },
                photos: {
                  where: { isPrimary: true },
                  take: 1,
                  select: {
                    image: true,
                  },
                },
              },
            });
          });

      return {
        status: 200,
        message: userId ? 'User updated successfully' : 'User saved successfully',
        user,
      };
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new BadRequestException('Email or phone already exists');
      }

      throw error;
    }
  }

  async userList(userDto: UserDto) {
    try {
      let { searchText, status, roleName, excludeRoleName, page, limit } = userDto;
      const pageNumber = Number(page) || 1;
      const limitNumber = Number(limit) || 10;
      // console.log(limitNumber);
      const skip = (pageNumber - 1) * limitNumber;
      let whereClause:any = {
        deletedAt: null,
        roles: {
          none: {
            role: {
              name: 'Super Admin',
            },
          },
        },
      };
      if (searchText) {
        whereClause = {
          OR: [
            ...(isNaN(Number(searchText)) ? [] : [{ id: BigInt(searchText) }]),
            {
              uuid: {
                contains: searchText,
              },
            },
            {
              firstName: {
                contains: searchText,
              },
            },
            {
              lastName: {
                contains: searchText,
              },
            },
            {
              name: {
                contains: searchText,
              },
            },
            {
              businessName: {
                contains: searchText,
              },
            },
            {
              email: {
                contains: searchText,
              },
            },
            {
              phone: {
                contains: searchText,
              },
            },
          ],
          roles: {
            none: {
              role: {
                name: 'Super Admin',
              },
            },
          },
        };
        whereClause.deletedAt = null;
      }
      if(status){
        whereClause.status = Number(status);
      }
      if (roleName) {
        whereClause.AND = [
          ...(whereClause.AND || []),
          {
            roles: {
              some: {
                role: {
                  name: roleName,
                },
              },
            },
          },
        ];
      }
      if (excludeRoleName) {
        whereClause.AND = [
          ...(whereClause.AND || []),
          {
            roles: {
              none: {
                role: {
                  name: excludeRoleName,
                },
              },
            },
          },
        ];
      }

      let queryConditions: any = {
        select: { id: true, uuid: true, employeeId: true, firstName: true, lastName: true, businessName: true, designation: true, preferredContactMethod: true, name: true, email: true, phone: true, status: true, isEmailVerified: true, isMobileVerified: true, emailVerifiedAt: true, mobileVerifiedAt: true, setupComplete: true, lastLoginAt: true, createdAt:true, updatedAt: true,
          profile: {
            select: {
              gender: true,
              bio: true,
              location: true,
              isLocationVerified: true,
              occupation: true,
              education: true,
              height: true,
              religion: true,
              politics: true,
              dob: true,
              latitude: true,
              longitude: true,
              notificationEnabled: true,
              createdAt: true,
              updatedAt: true
            },
          },
          roles: {
            select: {
              role: {
                select: {
                  name: true,
                },
              },
            },
          },
          photos: {
            where: { isPrimary: true },
            take: 1,
            select: {
              image: true,
            },
          },
        },
        where: whereClause,
        orderBy: {
            name: 'asc',
        },
        skip, 
        take: limitNumber
      };
      const [users, total] = await Promise.all([
        this.prisma.user.findMany(queryConditions),
        this.prisma.user.count({ where: whereClause }),
      ]);
      return {
        status: 200,
        users,
        meta: {
          total,
          page,
          limitNumber,
          totalPages: Math.ceil(total / limitNumber),
        },
      };
        
    } catch (error) {
      throw error;
    }
  }

  async getUser(id: string) {
    const user = await this.prisma.user.findFirst({
      where: {
        id: BigInt(id),
        deletedAt: null,
      },
      select: {
        id: true,
        uuid: true,
        employeeId: true,
        firstName: true,
        lastName: true,
        businessName: true,
        designation: true,
        preferredContactMethod: true,
        name: true,
        email: true,
        phone: true,
        status: true,
        isEmailVerified: true,
        isMobileVerified: true,
        emailVerifiedAt: true,
        mobileVerifiedAt: true,
        setupComplete: true,
        lastLoginAt: true,
        createdAt: true,
        updatedAt: true,
        profile: {
          select: {
            gender: true,
            bio: true,
            location: true,
            isLocationVerified: true,
            occupation: true,
            education: true,
            height: true,
            religion: true,
            politics: true,
            dob: true,
            latitude: true,
            longitude: true,
            notificationEnabled: true,
            createdAt: true,
            updatedAt: true,
          },
        },
        roles: {
          select: {
            role: {
              select: {
                name: true,
              },
            },
          },
        },
        photos: {
          where: { isPrimary: true },
          take: 1,
          select: {
            image: true,
          },
        },
      },
    });

    if (!user) {
      throw new BadRequestException('User not found');
    }

    return {
      status: 200,
      user,
    };
  }

  async updateProfile(id: string, profileDto: any, photo?: Express.Multer.File) {
    const userId = BigInt(id);
    const firstName = profileDto.firstName?.trim() || '';
    const lastName = profileDto.lastName?.trim() || '';
    const name = `${firstName} ${lastName}`.trim() || profileDto.name?.trim();
    const password = profileDto.password?.trim();
    const confirmPassword = profileDto.confirmPassword?.trim();
    const passwordRule = /^(?=.*[A-Za-z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;

    if (!name) {
      throw new BadRequestException('Name is required');
    }

    if (password || confirmPassword) {
      if (!password || !confirmPassword) {
        throw new BadRequestException('Password and confirm password are required');
      }

      if (password !== confirmPassword) {
        throw new BadRequestException("Confirm password doesn't match");
      }

      if (!passwordRule.test(password)) {
        throw new BadRequestException('Password must be at least 8 characters and include letters, numbers, and 1 special character');
      }
    }

    const existingUser = await this.prisma.user.findFirst({
      where: { id: userId, deletedAt: null },
      select: { id: true },
    });

    if (!existingUser) {
      throw new BadRequestException('User not found');
    }

    const user = await this.prisma.$transaction(async (tx) => {
      if (photo) {
        await tx.userPhoto.updateMany({
          where: { userId },
          data: { isPrimary: false },
        });
      }

      return tx.user.update({
        where: { id: userId },
        data: {
          firstName,
          lastName: lastName || null,
          businessName: profileDto.businessName?.trim() || null,
          designation: profileDto.designation?.trim() || null,
          preferredContactMethod: profileDto.preferredContactMethod?.trim() || null,
          name,
          phone: profileDto.phone?.trim() || null,
          ...(password ? { password: await bcrypt.hash(password, 10) } : {}),
          profile: {
            upsert: {
              create: {
                bio: profileDto.bio?.trim() || null,
                location: profileDto.location?.trim() || null,
              },
              update: {
                bio: profileDto.bio?.trim() || null,
                location: profileDto.location?.trim() || null,
              },
            },
          },
          ...(photo
            ? {
                photos: {
                  create: {
                    image: `/uploads/profile-images/${photo.filename}`,
                    isPrimary: true,
                  },
                },
              }
            : {}),
        },
      });
    });

    const profile = await this.getUser(user.id.toString());

    return {
      status: 200,
      message: 'Profile updated successfully',
      user: profile.user,
    };
  }

  async deleteUser(id: string) {
    const userId = BigInt(id);

    const user = await this.prisma.user.findFirst({
      where: {
        id: userId,
        deletedAt: null,
      },
      select: {
        id: true,
      },
    });

    if (!user) {
      throw new BadRequestException('User not found');
    }

    await this.prisma.user.update({
      where: {
        id: userId,
      },
      data: {
        deletedAt: new Date(),
        updatedAt: new Date(),
      },
    });

    return {
      status: 200,
      message: 'User deleted successfully',
    };
  }

}
