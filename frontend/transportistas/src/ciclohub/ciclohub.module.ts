import { Global, Module } from '@nestjs/common';
import { CicloHubService } from './ciclohub.service';

@Global()
@Module({
  providers: [CicloHubService],
  exports: [CicloHubService],
})
export class CicloHubModule {}
