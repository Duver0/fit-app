import { InputType, Field, Int } from '@nestjs/graphql'
import { ArrayMaxSize, IsArray, IsInt, IsOptional, IsString, IsUUID, Max, MaxLength, Min } from 'class-validator'

@InputType()
export class ImportRoutineDayInput {
  @Field(() => Int)
  @IsInt()
  @Min(0)
  @Max(6)
  dayOfWeek: number

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  name?: string

  @Field(() => [String])
  @IsArray()
  @ArrayMaxSize(50)
  @IsUUID('all', { each: true })
  exerciseIds: string[]
}
