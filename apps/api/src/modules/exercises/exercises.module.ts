import { Module } from '@nestjs/common'
import { ExercisesResolver, ExerciseFieldsResolver } from './exercises.resolver'
import { ExercisesService } from './exercises.service'
import { ExerciseImageService } from './exercise-image.service'
import { WgerService } from './wger.service'
import { GroupImagesModule } from '../group-images/group-image.module'

@Module({
  imports: [GroupImagesModule],
  providers: [ExercisesResolver, ExerciseFieldsResolver, ExercisesService, ExerciseImageService, WgerService],
  exports: [ExercisesService, WgerService],
})
export class ExercisesModule {}
