import { Resolver, Query, Mutation, Args, Int, ResolveField, Parent } from '@nestjs/graphql'
import { UseGuards } from '@nestjs/common'
import { RoutinesService } from './routines.service'
import { GqlAuthGuard } from '../auth/guards/gql-auth.guard'
import { CurrentUser } from '../../common/decorators/current-user.decorator'
import { User } from '../../common/models/user.model'
import { RoutineDay, RoutineExercise, ExerciseWithPerformance } from '../../common/models/routine.model'
import { Group } from '../../common/models/group.model'
import { ImportRoutineDayInput } from './routine.input'

@Resolver(() => RoutineExercise)
@UseGuards(GqlAuthGuard)
export class RoutinesResolver {
  constructor(private routinesService: RoutinesService) {}

  @ResolveField(() => Group, { nullable: true })
  group(@Parent() routineExercise: any): Group | null {
    // The exercise already includes group data from Prisma (included in routines.service)
    return routineExercise.exercise?.group || null
  }

  /**
   * @deprecated Flag routineEnabled irrelevante: la rutina siempre es visible.
   * Mantenida como no-op seguro/idempotente para no romper clientes viejos.
   */
  @Mutation(() => User, {
    deprecationReason: 'Rutina siempre visible. Campo ignorado por el cliente.',
  })
  async toggleRoutine(
    @CurrentUser() user: User,
    @Args('enabled') enabled: boolean,
  ) {
    return this.routinesService.toggleRoutine(user.id, enabled)
  }

  @Mutation(() => User)
  async toggleSingleGroupAutoEnter(
    @CurrentUser() user: User,
    @Args('enabled') enabled: boolean,
  ) {
    return this.routinesService.toggleSingleGroupAutoEnter(user.id, enabled)
  }

  @Query(() => [RoutineDay])
  async myRoutineDays(@CurrentUser() user: User) {
    return this.routinesService.getRoutineDays(user.id)
  }

  @Query(() => RoutineDay, { nullable: true })
  async routineDay(
    @CurrentUser() user: User,
    @Args('dayOfWeek', { type: () => Int }) dayOfWeek: number,
  ) {
    return this.routinesService.getRoutineDay(user.id, dayOfWeek)
  }

  @Query(() => [ExerciseWithPerformance])
  async myExercisesForRoutine(@CurrentUser() user: User) {
    return this.routinesService.getExercisesForRoutine(user.id)
  }

  @Mutation(() => RoutineDay)
  async addExerciseToDay(
    @CurrentUser() user: User,
    @Args('dayOfWeek', { type: () => Int }) dayOfWeek: number,
    @Args('exerciseId') exerciseId: string,
  ) {
    return this.routinesService.addExerciseToDay(user.id, dayOfWeek, exerciseId)
  }

  @Mutation(() => RoutineDay)
  async removeExerciseFromDay(
    @CurrentUser() user: User,
    @Args('dayOfWeek', { type: () => Int }) dayOfWeek: number,
    @Args('exerciseId') exerciseId: string,
  ) {
    return this.routinesService.removeExerciseFromDay(user.id, dayOfWeek, exerciseId)
  }

  @Mutation(() => RoutineDay)
  async updateRoutineDayName(
    @CurrentUser() user: User,
    @Args('dayOfWeek', { type: () => Int }) dayOfWeek: number,
    @Args('name', { nullable: true }) name?: string,
  ) {
    await this.routinesService.updateDayName(user.id, dayOfWeek, name || null)
    return this.routinesService.getRoutineDay(user.id, dayOfWeek)
  }

  @Mutation(() => RoutineDay)
  async swapRoutineDays(
    @CurrentUser() user: User,
    @Args('fromDayOfWeek', { type: () => Int }) fromDayOfWeek: number,
    @Args('toDayOfWeek', { type: () => Int }) toDayOfWeek: number,
  ) {
    return this.routinesService.swapRoutineDays(
      user.id,
      fromDayOfWeek,
      toDayOfWeek,
    )
  }

  @Mutation(() => [RoutineDay], {
    description: 'Reemplaza los días recibidos; los demás no se tocan.',
  })
  async importRoutine(
    @CurrentUser() user: User,
    @Args('days', { type: () => [ImportRoutineDayInput] }) days: ImportRoutineDayInput[],
  ) {
    return this.routinesService.importRoutine(user.id, days)
  }

  @Mutation(() => Boolean)
  async deleteRoutineDay(
    @CurrentUser() user: User,
    @Args('dayOfWeek', { type: () => Int }) dayOfWeek: number,
  ) {
    return this.routinesService.deleteRoutineDay(user.id, dayOfWeek)
  }

  @Mutation(() => RoutineDay)
  async reorderExercises(
    @CurrentUser() user: User,
    @Args('dayOfWeek', { type: () => Int }) dayOfWeek: number,
    @Args('exerciseIds', { type: () => [String] }) exerciseIds: string[],
  ) {
    return this.routinesService.reorderExercises(user.id, dayOfWeek, exerciseIds)
  }
}
