import { Module } from '@nestjs/common';
import { ThrottlerModule } from '@nestjs/throttler';
import { ContactCommunicationController } from './contact-communication.controller';
import { ContactCommunicationService } from './contact-communication.service';
import { ServiceEnquiryMailService } from './service-enquiry-mail.service';

@Module({
  imports: [ThrottlerModule.forRoot([{ ttl: 60000, limit: 5 }])],
  controllers: [ContactCommunicationController],
  providers: [ContactCommunicationService, ServiceEnquiryMailService],
})
export class ContactCommunicationModule {}
