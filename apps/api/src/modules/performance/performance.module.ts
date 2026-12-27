import { Module } from '@nestjs/common'
import { PerformanceResolver } from './performance.resolver'
import { PerformanceService } from './performance.service'
import { LadderResolver } from './ladder.resolver'
import { LadderService } from './ladder.service'

@Module({
  providers: [PerformanceResolver, PerformanceService, LadderResolver, LadderService],
  exports: [PerformanceService],
})
export class PerformanceModule {}
