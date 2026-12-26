import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { ChatbotModule } from './chatbot/chatbot.module';
import { MenuModule } from './menu/menu.module';
import { AppController } from './app.controller';
import { ContentManagementModule } from './content-management/content-management.module';
import { AppService } from './app.service';
import { AuthModule } from './auth/auth.module';
import { ConfigModule } from '@nestjs/config';
import { UserModule } from './user/user.module';
import { ApiModule } from './api/api.module';
import { RoleModule } from './role/role.module';
import { ServeStaticModule } from '@nestjs/serve-static';
import { join } from 'path';
import { PageModule } from './page/page.module';
import { LocationModule } from './location/location.module';
import { ServiceModule } from './service/service.module';
import { TestimonialModule } from './testimonial/testimonial.module';
import { CustomFieldModule } from './custom-field/custom-field.module';
import { SettingsModule } from './settings/settings.module';
import { ContactCommunicationModule } from './contact-communication/contact-communication.module';
import { FrontendMenuModule } from './frontend-menu/frontend-menu.module';

@Module({
  imports: [
    PrismaModule,
    ContentManagementModule,
    DashboardModule,
    ChatbotModule,
    MenuModule,
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    AuthModule,
    UserModule,
    RoleModule,
    PageModule,
    LocationModule,
    ServiceModule,
    TestimonialModule,
    CustomFieldModule,
    SettingsModule,
    ContactCommunicationModule,
    FrontendMenuModule,
    ApiModule,
    ServeStaticModule.forRoot({
      rootPath: join(process.cwd(), 'uploads'),
      serveRoot: '/uploads',
    }),
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
