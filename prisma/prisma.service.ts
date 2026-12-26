import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { PrismaMariaDb } from '@prisma/adapter-mariadb';

function createMariaDbAdapter() {
  const databaseUrl = process.env.DATABASE_URL;

  if (!databaseUrl) {
    throw new Error('DATABASE_URL is not set');
  }

  const url = new URL(databaseUrl);

  return new PrismaMariaDb({
    host: url.hostname,
    port: url.port ? Number(url.port) : 3306,
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: url.pathname.replace(/^\//, ''),
    ...(url.searchParams.get('connection_limit')
      ? { connectionLimit: Number(url.searchParams.get('connection_limit')) }
      : {}),
    ...(url.searchParams.get('pool_timeout')
      ? { acquireTimeout: Number(url.searchParams.get('pool_timeout')) * 1000 }
      : {}),
  });
}

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  constructor() {
    super({ adapter: createMariaDbAdapter() });
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }

  async onModuleInit() {
    try {
      await this.$queryRaw`SELECT 1`;
      console.log('Database connected successfully');
    } catch (error) {
      console.error('Database connection failed', error);
    }
  }
}
