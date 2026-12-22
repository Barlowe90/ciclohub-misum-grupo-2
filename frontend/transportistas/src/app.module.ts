import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AuthModule } from './auth/auth.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { DataModule } from './data/data.module';

@Module({
  imports: [DataModule, AuthModule, DashboardModule],
  controllers: [AppController],
})
export class AppModule {}
