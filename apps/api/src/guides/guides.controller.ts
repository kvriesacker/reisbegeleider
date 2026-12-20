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

/** Fields a guide may edit on their own profile (reisbegeleider site). */
const EDITABLE_TEXT = ['name', 'email', 'phone', 'address', 'shirtSize', 'emergencyName', 'emergencyPhone'] as const;
const EDITABLE_LISTS = ['languages', 'countries', 'skills'] as const;
const SHIRT_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];

export type GuideUpdate = Partial<
  Record<(typeof EDITABLE_TEXT)[number], string | null> &
    Record<(typeof EDITABLE_LISTS)[number], string[]> & { birthDate: string | null }
>;

/** Validates and whitelists a profile update. Exported for unit tests. */
export function toGuideUpdate(body: Record<string, unknown>) {
  const data: Record<string, unknown> = {};
  for (const key of EDITABLE_TEXT) {
    if (!(key in body)) continue;
    const v = body[key];
    if (v !== null && typeof v !== 'string') throw new BadRequestException(`${key} moet tekst zijn`);
    data[key] = typeof v === 'string' ? v.trim() || null : null;
  }
  for (const key of EDITABLE_LISTS) {
    if (!(key in body)) continue;
    const v = body[key];
    if (!Array.isArray(v) || v.some((x) => typeof x !== 'string')) {
      throw new BadRequestException(`${key} moet een lijst van teksten zijn`);
    }
    data[key] = [...new Set(v.map((x: string) => x.trim()).filter(Boolean))];
  }
  if ('birthDate' in body) {
    const v = body.birthDate;
    if (v === null || v === '') data.birthDate = null;
    else if (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)) data.birthDate = new Date(v);
    else throw new BadRequestException('birthDate moet YYYY-MM-DD zijn');
  }
  if (data.name === null) throw new BadRequestException('naam is verplicht');
  if (data.email === null) throw new BadRequestException('e-mail is verplicht');
  if (typeof data.email === 'string' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
    throw new BadRequestException('ongeldig e-mailadres');
  }
  if (typeof data.shirtSize === 'string' && !SHIRT_SIZES.includes(data.shirtSize)) {
    throw new BadRequestException(`kledingmaat moet een van ${SHIRT_SIZES.join(', ')} zijn`);
  }
  return data;
}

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
      include: {
        trips: { orderBy: { startDate: 'asc' } },
        applications: {
          orderBy: { createdAt: 'desc' },
          include: { trip: { select: { id: true, name: true, startDate: true } } },
        },
      },
    });
    if (!guide) throw new NotFoundException(`Begeleider ${id} bestaat niet`);
    return guide;
  }

  // TODO(auth): once there is a login, only the guide themself (or an admin) may do this.
  @Patch(':id')
  async update(@Param('id', ParseIntPipe) id: number, @Body() body: Record<string, unknown>) {
    const data = toGuideUpdate(body ?? {});
    const exists = await this.prisma.guide.findUnique({ where: { id }, select: { id: true } });
    if (!exists) throw new NotFoundException(`Begeleider ${id} bestaat niet`);
    if (typeof data.email === 'string') {
      const other = await this.prisma.guide.findFirst({ where: { email: data.email, NOT: { id } } });
      if (other) throw new BadRequestException('dit e-mailadres is al in gebruik');
    }
    return this.prisma.guide.update({ where: { id }, data });
  }
}
