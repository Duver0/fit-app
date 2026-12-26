import { Resolver, Mutation, Args } from '@nestjs/graphql'
import { AuthService } from './auth.service'
import { UseGuards } from '@nestjs/common'
import { AuthPayload, User } from '../../common/models'
import { CurrentUser } from '../../common/decorators/current-user.decorator'
import { GqlAuthGuard } from './guards/gql-auth.guard'
import { RegisterInput, LoginInput } from './dto/auth.input'

@Resolver()
export class AuthResolver {
  constructor(private authService: AuthService) {}

  @Mutation(() => AuthPayload)
  async register(@Args('input') input: RegisterInput) {
    return this.authService.register(input)
  }

  @Mutation(() => AuthPayload)
  async login(@Args('input') input: LoginInput) {
    return this.authService.loginWithEmail(input)
  }

  /** Renueva la sesión: exige un token todavía vigente y devuelve uno nuevo. */
  @Mutation(() => AuthPayload)
  @UseGuards(GqlAuthGuard)
  async refreshSession(@CurrentUser() user: User) {
    return this.authService.refreshSession(user.id)
  }
}
