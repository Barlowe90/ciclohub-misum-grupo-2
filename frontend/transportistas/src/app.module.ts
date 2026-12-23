import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AuthModule } from './auth/auth.module';
import { DataModule } from './data/data.module';

@Module({
  imports: [DataModule, AuthModule],
  controllers: [AppController],
})
export class AppModule {}
