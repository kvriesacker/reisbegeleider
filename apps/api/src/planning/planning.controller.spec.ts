import { BadRequestException, NotFoundException } from '@nestjs/common';
import { PlanningController } from './planning.controller.js';
import type { PrismaService } from '../prisma/prisma.service.js';

describe('PlanningController', () => {
  const trip = { findMany: vi.fn(), findUnique: vi.fn(), update: vi.fn() };
  const guide = { findMany: vi.fn() };
  const application = { findMany: vi.fn(), findFirst: vi.fn(), update: vi.fn() };
  const $transaction = vi.fn((ops: Promise<unknown>[]) => Promise.all(ops));
  const controller = new PlanningController({ trip, guide, application, $transaction } as unknown as PrismaService);

  beforeEach(() => vi.clearAllMocks());

  it('flattens assigned guides to ids', async () => {
    trip.findMany.mockResolvedValue([{ id: 1, name: 'A', guides: [{ id: 3 }, { id: 4 }] }]);
    guide.findMany.mockResolvedValue([]);
    application.findMany.mockResolvedValue([]);
    const res = await controller.findAll();
    expect(res.trips).toEqual([{ id: 1, name: 'A', guideIds: [3, 4] }]);
  });

  it('refuses to select a guide who did not apply', async () => {
    application.findFirst.mockResolvedValue(null);
    await expect(controller.assign(1, 2)).rejects.toBeInstanceOf(BadRequestException);
    expect(trip.update).not.toHaveBeenCalled();
  });

  it('only counts applications that were not rejected', async () => {
    application.findFirst.mockResolvedValue(null);
    await controller.assign(1, 2).catch(() => undefined);
    expect(application.findFirst).toHaveBeenCalledWith({
      where: { tripId: 1, guideId: 2, status: { not: 'Afgewezen' } },
    });
  });

  it('refuses when the trip already has enough guides', async () => {
    application.findFirst.mockResolvedValue({ id: 9 });
    trip.findUnique.mockResolvedValue({ guidesNeeded: 1, guides: [{ id: 5 }] });
    await expect(controller.assign(1, 2)).rejects.toBeInstanceOf(BadRequestException);
    expect(trip.update).not.toHaveBeenCalled();
  });

  it('selects a candidate and approves the application', async () => {
    application.findFirst.mockResolvedValue({ id: 9 });
    trip.findUnique.mockResolvedValue({ guidesNeeded: 2, guides: [{ id: 5 }] });
    trip.update.mockResolvedValue({ id: 1, guides: [{ id: 2 }] });
    application.update.mockResolvedValue({ id: 9 });
    await expect(controller.assign(1, 2)).resolves.toEqual({
      tripId: 1,
      guideIds: [2],
      application: { id: 9, status: 'Goedgekeurd' },
    });
    expect(application.update).toHaveBeenCalledWith({ where: { id: 9 }, data: { status: 'Goedgekeurd' } });
  });

  it('returns 404 when unselecting on a missing trip', async () => {
    trip.findUnique.mockResolvedValue(null);
    await expect(controller.unassign(99, 2)).rejects.toBeInstanceOf(NotFoundException);
  });

  it('unselects and puts the approved application back in review', async () => {
    trip.findUnique.mockResolvedValue({ id: 1 });
    application.findFirst.mockResolvedValue({ id: 9 });
    trip.update.mockResolvedValue({ id: 1, guides: [] });
    application.update.mockResolvedValue({ id: 9 });
    await expect(controller.unassign(1, 2)).resolves.toEqual({
      tripId: 1,
      guideIds: [],
      application: { id: 9, status: 'In behandeling' },
    });
  });
});
