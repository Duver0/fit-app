import { Resolver, Mutation, Query, Args } from '@nestjs/graphql'
import { UseGuards } from '@nestjs/common'
import { InvitationsService } from './invitations.service'
import { GqlAuthGuard } from '../auth/guards/gql-auth.guard'
import { GroupAccessService } from '../../common/services/group-access.service'
import { CurrentUser } from '../../common/decorators/current-user.decorator'
import { Invitation, UserSearchResult } from '../../common/models'
import { User } from '../../common/models'

@Resolver()
@UseGuards(GqlAuthGuard)
export class InvitationsResolver {
  constructor(
    private invitationsService: InvitationsService,
    private access: GroupAccessService,
  ) {}

  @Query(() => [UserSearchResult])
  async searchUsers(@Args('query') query: string) {
    return this.invitationsService.searchUsers(query)
  }

  @Mutation(() => Invitation)
  async inviteToGroup(
    @CurrentUser() user: User,
    @Args('groupId') groupId: string,
    @Args('inviteeIdentifier') inviteeIdentifier: string,
  ) {
    await this.access.assertGroup(user, groupId)
    return this.invitationsService.invite(groupId, inviteeIdentifier, user.id)
  }

  @Mutation(() => Boolean)
  async acceptInvitation(
    @CurrentUser() user: User,
    @Args('invitationId') invitationId: string,
  ) {
    return this.invitationsService.accept(invitationId, user.id)
  }

  @Mutation(() => Boolean)
  async declineInvitation(
    @CurrentUser() user: User,
    @Args('invitationId') invitationId: string,
  ) {
    return this.invitationsService.decline(invitationId, user.id)
  }

  @Query(() => [Invitation])
  async myInvitations(@CurrentUser() user: User) {
    return this.invitationsService.findByUser(user.id)
  }
}
