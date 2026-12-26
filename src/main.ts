import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config'; // Import ConfigService
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';

(BigInt.prototype as any).toJSON = function () {
  return this.toString();
};

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableShutdownHooks();
  
  // Access the ConfigService instance
  const configService = app.get(ConfigService);
  
  // Get variables from .env (e.g., API_PREFIX=api/v1)
  const apiPrefix = configService.get<string>('API_PREFIX', 'api/v1');
  const port = configService.get<number>('PORT', 3000);
  const origin = configService.get<string>('CORS_ORIGIN', '');
  const allowedOrigins = origin
    ? origin.split(',').map((item) => item.trim()).filter(Boolean)
    : ['http://localhost:4001', 'http://127.0.0.1:4001'];

  app.setGlobalPrefix(apiPrefix); 
  app.enableCors({ 
    origin: (requestOrigin, callback) => {
      if (!requestOrigin) return callback(null, true);
      return callback(null, allowedOrigins.includes(requestOrigin));
    },
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // Automatically strips out properties not defined in the DTO
      forbidNonWhitelisted: true, // Throws an error if unknown properties are passed
      transform: true, // Automatically transforms payloads to be objects typed after their DTO classes
    }),
  );

  app.useGlobalFilters(new HttpExceptionFilter());
  
  await app.listen(port);
}

bootstrap();
