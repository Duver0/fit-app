import { Global, Module } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { AuditService } from './audit.service'
import { GroupAccessService } from './group-access.service'
import { UsersModule } from '../../modules/users/users.module'

@Global()
@Module({
  imports: [UsersModule],
  providers: [AuditService, GroupAccessService],
  exports: [AuditService, GroupAccessService],
})
export class CommonServicesModule {}
