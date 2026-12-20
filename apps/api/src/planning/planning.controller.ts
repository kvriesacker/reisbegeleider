import {
  BadRequestException,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  ParseIntPipe,
  Put,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

/** A guide is a candidate for a trip when they have an application that wasn't rejected. */
const candidateWhere = (tripId: number, guideId: number) =>
  ({ tripId, guideId, status: { not: 'Afgewezen' } }) as const;

@Controller()
export class PlanningController {
  constructor(private readonly prisma: PrismaService) {}

  /** Everything the planning grid needs: trips by date, guides by name, all applications. */
  @Get('planning')
  async findAll() {
    const [trips, guides, applications] = await Promise.all([
      this.prisma.trip.findMany({
        orderBy: [{ startDate: 'asc' }, { name: 'asc' }],
        select: {
          id: true,
          name: true,
          destination: true,
          startDate: true,
          endDate: true,
          status: true,
          guidesNeeded: true,
          guides: { select: { id: true } },
        },
      }),
      this.prisma.guide.findMany({ orderBy: { name: 'asc' }, select: { id: true, name: true, status: true } }),
      this.prisma.application.findMany({
        orderBy: { createdAt: 'asc' },
        select: { id: true, tripId: true, guideId: true, status: true },
      }),
    ]);
    return {
      trips: trips.map(({ guides: g, ...t }) => ({ ...t, guideIds: g.map((x) => x.id) })),
      guides,
      applications,
    };
  }

  /** Select a guide for a trip. Only allowed when the guide applied for it. */
  @Put('trips/:tripId/guides/:guideId')
  async assign(@Param('tripId', ParseIntPipe) tripId: number, @Param('guideId', ParseIntPipe) guideId: number) {
    const application = await this.prisma.application.findFirst({ where: candidateWhere(tripId, guideId) });
    if (!application) {
      throw new BadRequestException('Deze begeleider heeft zich niet kandidaat gesteld voor deze reis');
    }
    const current = await this.prisma.trip.findUnique({
      where: { id: tripId },
      select: { guidesNeeded: true, guides: { select: { id: true } } },
    });
    if (!current) throw new NotFoundException(`Reis ${tripId} bestaat niet`);
    const already = current.guides.some((g) => g.id === guideId);
    if (!already && current.guides.length >= current.guidesNeeded) {
      throw new BadRequestException(
        `Deze reis heeft al genoeg begeleiders (${current.guides.length}/${current.guidesNeeded})`,
      );
    }
    const [trip] = await this.prisma.$transaction([
      this.prisma.trip.update({
        where: { id: tripId },
        data: { guides: { connect: { id: guideId } } },
        select: { id: true, guides: { select: { id: true } } },
      }),
      this.prisma.application.update({ where: { id: application.id }, data: { status: 'Goedgekeurd' } }),
    ]);
    return { tripId: trip.id, guideIds: trip.guides.map((g) => g.id), application: { id: application.id, status: 'Goedgekeurd' } };
  }

  /** Undo a selection. The guide's approved application goes back to "In behandeling". */
  @Delete('trips/:tripId/guides/:guideId')
  async unassign(@Param('tripId', ParseIntPipe) tripId: number, @Param('guideId', ParseIntPipe) guideId: number) {
    const exists = await this.prisma.trip.findUnique({ where: { id: tripId }, select: { id: true } });
    if (!exists) throw new NotFoundException(`Reis ${tripId} bestaat niet`);
    const approved = await this.prisma.application.findFirst({ where: { tripId, guideId, status: 'Goedgekeurd' } });
    const [trip] = await this.prisma.$transaction([
      this.prisma.trip.update({
        where: { id: tripId },
        data: { guides: { disconnect: { id: guideId } } },
        select: { id: true, guides: { select: { id: true } } },
      }),
      ...(approved
        ? [this.prisma.application.update({ where: { id: approved.id }, data: { status: 'In behandeling' } })]
        : []),
    ]);
    return {
      tripId: trip.id,
      guideIds: trip.guides.map((g) => g.id),
      application: approved ? { id: approved.id, status: 'In behandeling' } : null,
    };
  }
}
