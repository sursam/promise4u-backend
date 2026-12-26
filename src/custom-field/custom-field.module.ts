import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/prisma.module';
import { CustomFieldController } from './custom-field.controller';
import { CustomFieldService } from './custom-field.service';
import { PageCustomFieldService } from './page-custom-field.service';
import { CustomFieldGroupController } from './custom-field-group.controller';
import { CustomFieldGroupService } from './custom-field-group.service';

@Module({
  imports: [PrismaModule],
  controllers: [CustomFieldController, CustomFieldGroupController],
  providers: [CustomFieldService, CustomFieldGroupService, PageCustomFieldService],
  exports: [CustomFieldService, PageCustomFieldService],
})
export class CustomFieldModule {}
