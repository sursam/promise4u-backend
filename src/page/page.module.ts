import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module';
import { PageController } from './page.controller';
import { PageService } from './page.service';
import { CustomFieldModule } from '../custom-field/custom-field.module';

@Module({
  imports: [PrismaModule, CustomFieldModule],
  controllers: [PageController],
  providers: [PageService],
})
export class PageModule {}
