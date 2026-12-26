import { Module, Global } from '@nestjs/common';
import { PrismaService } from './prisma.service';

@Global() // Optional: Makes PrismaModule available globally without explicit import
@Module({
  providers: [PrismaService],
  exports: [PrismaService], // Must export to be visible to other modules
})
export class PrismaModule {}