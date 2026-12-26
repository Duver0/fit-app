import { Resolver, Query, Args, Int } from '@nestjs/graphql'
import { UseGuards } from '@nestjs/common'
import { RankingService } from './ranking.service'
import { GqlAuthGuard } from '../auth/guards/gql-auth.guard'
import { CurrentUser } from '../../common/decorators/current-user.decorator'
import { GroupAccessService } from '../../common/services/group-access.service'
import { RankingConnection, ExerciseRankingPreview, User } from '../../common/models'

@Resolver()
@UseGuards(GqlAuthGuard)
export class RankingResolver {
  constructor(
    private rankingService: RankingService,
    private access: GroupAccessService,
  ) {}

  @Query(() => RankingConnection)
  async ranking(
    @CurrentUser() user: User,
    @Args('exerciseId') exerciseId: string,
    @Args('page', { nullable: true, type: () => Int }) page?: number,
    @Args('limit', { nullable: true, type: () => Int }) limit?: number,
  ) {
    await this.access.assertExercise(user, exerciseId)
    return this.rankingService.getRanking(exerciseId, page || 1, limit || 20)
  }

  @Query(() => [ExerciseRankingPreview])
  async top3Ranking(@CurrentUser() user: User, @Args('groupId') groupId: string) {
    await this.access.assertGroup(user, groupId)
    return this.rankingService.getTop3(groupId)
  }
}
