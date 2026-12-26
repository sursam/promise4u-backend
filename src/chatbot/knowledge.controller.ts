import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { ChatbotKnowledgeStatus } from '@prisma/client';
import { Transform } from 'class-transformer';
import { IsEnum, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { JwtAuthGuard } from '../auth/guards/jwt.guard';
import { KnowledgeService } from './knowledge.service';

type AdminRequest = { user: { id: bigint; status: number } };
const trim = ({ value }: { value: unknown }) => typeof value === 'string' ? value.trim() : value;

export class SaveKnowledgeDto {
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(191)
  title: string;

  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(6000)
  content: string;

  @Transform(trim)
  @IsOptional()
  @IsString()
  @MaxLength(500)
  sourceUrl?: string;

  @IsEnum(ChatbotKnowledgeStatus)
  status: ChatbotKnowledgeStatus;
}

@Controller('chatbot/knowledge')
@UseGuards(JwtAuthGuard)
export class KnowledgeController {
  constructor(private readonly knowledge: KnowledgeService) {}

  @Get()
  async list(@Req() req: AdminRequest) {
    await this.knowledge.authorize(req.user, 'view');
    return this.knowledge.list();
  }

  @Post()
  async create(@Req() req: AdminRequest, @Body() dto: SaveKnowledgeDto) {
    await this.knowledge.authorize(req.user, 'add');
    return this.knowledge.save(dto);
  }

  @Patch(':id')
  async update(@Req() req: AdminRequest, @Param('id', new ParseUUIDPipe()) id: string, @Body() dto: SaveKnowledgeDto) {
    await this.knowledge.authorize(req.user, 'edit');
    return this.knowledge.save(dto, id);
  }
}
