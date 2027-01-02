import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AuthModule } from './auth/auth.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { DataModule } from './data/data.module';
import { CicloHubModule } from './ciclohub/ciclohub.module';
import { StationsModule } from './stations/stations.module';
import { TransfersModule } from './transfers/transfers.module';

@Module({
  imports: [
    DataModule,
    AuthModule,
    DashboardModule,
    CicloHubModule,
    StationsModule,
    TransfersModule,
  ],
  controllers: [AppController],
})
export class AppModule {}
