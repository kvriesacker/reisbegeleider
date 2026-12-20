import { BadRequestException, NotFoundException } from '@nestjs/common';
import { ApplicationsController } from './applications.controller.js';
import type { PrismaService } from '../prisma/prisma.service.js';

describe('ApplicationsController', () => {
  const application = { findMany: vi.fn(), findUnique: vi.fn(), update: vi.fn() };
  const controller = new ApplicationsController({ application } as unknown as PrismaService);

  beforeEach(() => vi.resetAllMocks());

  it('rejects an unknown status', async () => {
    await expect(controller.updateStatus(1, { status: 'Misschien' })).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(application.update).not.toHaveBeenCalled();
  });

  it('returns 404 for a missing application', async () => {
    application.findUnique.mockResolvedValue(null);
    await expect(controller.updateStatus(99, { status: 'Goedgekeurd' })).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('updates the status', async () => {
    application.findUnique.mockResolvedValue({ id: 1 });
    application.update.mockResolvedValue({ id: 1, status: 'Goedgekeurd' });
    await expect(controller.updateStatus(1, { status: 'Goedgekeurd' })).resolves.toEqual({
      id: 1,
      status: 'Goedgekeurd',
    });
  });
});
