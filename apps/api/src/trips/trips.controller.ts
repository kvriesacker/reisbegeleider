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

const guideSummary = { select: { id: true, name: true, phone: true } } as const;

/** Guide plus the trips they're already selected for, so the admin can plan around them. */
const guideWithTrips = {
  select: {
    ...guideSummary.select,
    trips: { select: { id: true, name: true, startDate: true, endDate: true }, orderBy: { startDate: 'asc' } },
  },
} as const;

@Controller('trips')
export class TripsController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  findAll() {
    return this.prisma.trip.findMany({
      orderBy: { startDate: 'asc' },
      include: { guides: guideSummary },
    });
  }

  @Get(':id')
  async findOne(@Param('id', ParseIntPipe) id: number) {
    const trip = await this.prisma.trip.findUnique({
      where: { id },
      include: {
        guides: guideWithTrips,
        applications: { include: { guide: guideWithTrips }, orderBy: { createdAt: 'desc' } },
      },
    });
    if (!trip) throw new NotFoundException(`Reis ${id} bestaat niet`);
    return trip;
  }

  /** Admin: set how many guides a trip needs. Can't go below the number already selected. */
  @Patch(':id')
  async update(@Param('id', ParseIntPipe) id: number, @Body() body: { guidesNeeded?: unknown }) {
    const needed = Number(body?.guidesNeeded);
    if (!Number.isInteger(needed) || needed < 1 || needed > 20) {
      throw new BadRequestException('guidesNeeded moet een geheel getal tussen 1 en 20 zijn');
    }
    const trip = await this.prisma.trip.findUnique({ where: { id }, select: { _count: { select: { guides: true } } } });
    if (!trip) throw new NotFoundException(`Reis ${id} bestaat niet`);
    if (needed < trip._count.guides) {
      throw new BadRequestException(`Er zijn al ${trip._count.guides} begeleiders gekozen. Verwijder er eerst een.`);
    }
    return this.prisma.trip.update({ where: { id }, data: { guidesNeeded: needed }, select: { id: true, guidesNeeded: true } });
  }
}
