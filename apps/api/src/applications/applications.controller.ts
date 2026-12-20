import {
  BadRequestException,
  Body,
  Controller,
  Get,
  NotFoundException,
  Param,
  ParseIntPipe,
  Patch,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

export const APPLICATION_STATUSES = ['Nieuw', 'In behandeling', 'Goedgekeurd', 'Afgewezen'] as const;
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

const include = {
  guide: { select: { id: true, name: true } },
  trip: { select: { id: true, name: true, startDate: true } },
} as const;

@Controller('applications')
export class ApplicationsController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  findAll() {
    return this.prisma.application.findMany({ orderBy: { createdAt: 'desc' }, include });
  }

  @Patch(':id')
  async updateStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: { status?: string },
  ) {
    if (!APPLICATION_STATUSES.includes(body?.status as ApplicationStatus)) {
      throw new BadRequestException(`status moet een van ${APPLICATION_STATUSES.join(', ')} zijn`);
    }
    const exists = await this.prisma.application.findUnique({ where: { id } });
    if (!exists) throw new NotFoundException(`Aanmelding ${id} bestaat niet`);
    return this.prisma.application.update({ where: { id }, data: { status: body.status }, include });
  }
}
