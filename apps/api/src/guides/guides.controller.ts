import { Controller, Get, NotFoundException, Param, ParseIntPipe } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Controller('guides')
export class GuidesController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  findAll() {
    return this.prisma.guide.findMany({ orderBy: { name: 'asc' } });
  }

  @Get(':id')
  async findOne(@Param('id', ParseIntPipe) id: number) {
    const guide = await this.prisma.guide.findUnique({
      where: { id },
      include: { trips: { orderBy: { startDate: 'asc' } } },
    });
    if (!guide) throw new NotFoundException(`Begeleider ${id} bestaat niet`);
    return guide;
  }
}
