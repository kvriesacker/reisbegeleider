import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './prisma/prisma.module.js';
import { HealthController } from './health/health.controller.js';
import { TripsController } from './trips/trips.controller.js';
import { GuidesController } from './guides/guides.controller.js';
import { ApplicationsController } from './applications/applications.controller.js';
import { PlanningController } from './planning/planning.controller.js';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true }), PrismaModule],
  controllers: [HealthController, TripsController, GuidesController, ApplicationsController, PlanningController],
})
export class AppModule {}
