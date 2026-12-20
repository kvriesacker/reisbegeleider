import { Controller, Get, NotFoundException, Param, ParseIntPipe } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

const guideSummary = { select: { id: true, name: true, phone: true } } as const;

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
        guides: guideSummary,
        applications: { include: { guide: guideSummary }, orderBy: { createdAt: 'desc' } },
      },
    });
    if (!trip) throw new NotFoundException(`Reis ${id} bestaat niet`);
    return trip;
  }
}
