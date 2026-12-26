import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module';
import { FrontendMenuController } from './frontend-menu.controller';
import { FrontendMenuService } from './frontend-menu.service';

@Module({
  imports: [PrismaModule],
  controllers: [FrontendMenuController],
  providers: [FrontendMenuService],
})
export class FrontendMenuModule {}
