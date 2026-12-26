import { Injectable, Logger } from '@nestjs/common'
import { GroupImageService } from '../group-images/group-image.service'
import { findCatalogImage } from './exercise-image-catalog'

/** Crear un ejercicio no debe quedarse esperando a un buscador lento. */
const SEARCH_TIMEOUT_MS = 3000

@Injectable()
export class ExerciseImageService {
  private readonly logger = new Logger(ExerciseImageService.name)

  constructor(private groupImages: GroupImageService) {}

  /**
   * Imagen de referencia para un ejercicio: primero el catálogo (foto del
   * ejercicio exacto) y, si no está, una foto de stock. Nunca lanza: sin
   * imagen, el ejercicio se crea igual y la app muestra su inicial.
   */
  async findFor(name: string): Promise<string | null> {
    const fromCatalog = findCatalogImage(name)
    if (fromCatalog) return fromCatalog

    let timer: NodeJS.Timeout | undefined
    try {
      return await Promise.race([
        this.groupImages.findStablePhoto(`${name} gym exercise`),
        new Promise<null>((resolve) => {
          timer = setTimeout(() => resolve(null), SEARCH_TIMEOUT_MS)
        }),
      ])
    } catch (error) {
      this.logger.warn(`No image for "${name}": ${(error as Error).message}`)
      return null
    } finally {
      clearTimeout(timer)
    }
  }
}
