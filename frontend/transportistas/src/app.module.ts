import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AuthModule } from './auth/auth.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { DataModule } from './data/data.module';
import { CicloHubModule } from './ciclohub/ciclohub.module';
import { StationsModule } from './stations/stations.module';

@Module({
  imports: [DataModule, AuthModule, DashboardModule, CicloHubModule, StationsModule],
  controllers: [AppController],
})
export class AppModule {}
