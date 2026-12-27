import { ObjectType, Field, ID, Int, Float } from '@nestjs/graphql'
import { User } from './user.model'

@ObjectType()
export class LadderMark {
  @Field(() => ID)
  id: string

  @Field(() => ID)
  exerciseId: string

  @Field(() => User)
  user: User

  @Field(() => Int, { description: 'Último escalón completado (la escalera empieza en 3)' })
  topStep: number

  @Field(() => Float, { nullable: true, description: 'Peso en kg (solo para ejercicios REPS_AND_WEIGHT)' })
  weight?: number

  @Field(() => Float, { description: 'Total de reps, o total × peso' })
  value: number

  @Field()
  updatedAt: Date
}
