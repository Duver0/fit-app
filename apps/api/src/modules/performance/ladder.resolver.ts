import { Resolver, Mutation, Query, Args } from '@nestjs/graphql'
import { UseGuards } from '@nestjs/common'
import { LadderService } from './ladder.service'
import { GqlAuthGuard } from '../auth/guards/gql-auth.guard'
import { CurrentUser } from '../../common/decorators/current-user.decorator'
import { GroupAccessService } from '../../common/services/group-access.service'
import { LadderMark, User } from '../../common/models'
import { UpsertLadderInput } from './dto/performance.input'

@Resolver()
@UseGuards(GqlAuthGuard)
export class LadderResolver {
  constructor(
    private ladderService: LadderService,
    private access: GroupAccessService,
  ) {}

  @Mutation(() => LadderMark)
  async upsertLadder(@CurrentUser() user: User, @Args('input') input: UpsertLadderInput) {
    return this.ladderService.upsert(user.id, input)
  }

  @Query(() => [LadderMark])
  async ladderRanking(@CurrentUser() user: User, @Args('exerciseId') exerciseId: string) {
    await this.access.assertExercise(user, exerciseId)
    return this.ladderService.ranking(exerciseId)
  }
}
