import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import { Transform, Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsIn, IsOptional, IsString, MaxLength, MinLength, ValidateNested } from 'class-validator';
import { ChatbotService } from './chatbot.service';

class ChatTurn {
  @IsIn(['user', 'assistant'])
  role: 'user' | 'assistant';

  @IsString()
  @MinLength(1)
  @MaxLength(1600)
  content: string;
}

class ChatMessage {
  @Transform(({ value }) => typeof value === 'string' ? value.trim() : value)
  @IsString()
  @MinLength(1)
  @MaxLength(800)
  message: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(8)
  @ValidateNested({ each: true })
  @Type(() => ChatTurn)
  history?: ChatTurn[];
}

@Controller('chatbot')
@UseGuards(ThrottlerGuard)
export class ChatbotController {
  constructor(private readonly chatbot: ChatbotService) {}

  @Post('message')
  message(@Body() body: ChatMessage) {
    return this.chatbot.message(body.message, body.history);
  }
}
