import { Module } from '@nestjs/common';
import { StationsModule } from '../stations/stations.module';
import { DashboardController } from './dashboard.controller';

@Module({
  imports: [StationsModule],
  controllers: [DashboardController],
})
export class DashboardModule {}
