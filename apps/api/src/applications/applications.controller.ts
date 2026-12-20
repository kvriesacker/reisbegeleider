import {
  BadRequestException,
  Body,
  Controller,
  Get,
  NotFoundException,
  Param,
  ParseIntPipe,
  Patch,
  Post,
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

  /** A guide signs up for a trip (reisbegeleider site). */
  // TODO(auth): guideId should come from the logged-in user, not the request body.
  @Post()
  async create(@Body() body: { guideId?: unknown; tripId?: unknown; message?: unknown }) {
    const guideId = Number(body?.guideId);
    const tripId = Number(body?.tripId);
    if (!Number.isInteger(guideId) || !Number.isInteger(tripId)) {
      throw new BadRequestException('guideId en tripId zijn verplicht');
    }
    const message = typeof body.message === 'string' ? body.message.trim().slice(0, 1000) || null : null;
    const [guide, trip] = await Promise.all([
      this.prisma.guide.findUnique({ where: { id: guideId }, select: { id: true } }),
      this.prisma.trip.findUnique({ where: { id: tripId }, select: { id: true } }),
    ]);
    if (!guide) throw new NotFoundException(`Begeleider ${guideId} bestaat niet`);
    if (!trip) throw new NotFoundException(`Reis ${tripId} bestaat niet`);
    const open = await this.prisma.application.findFirst({
      where: { guideId, tripId, status: { not: 'Afgewezen' } },
    });
    if (open) throw new BadRequestException('Je bent al aangemeld voor deze reis');
    return this.prisma.application.create({ data: { guideId, tripId, message }, include });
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
