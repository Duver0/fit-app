import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import AsyncStorage from '@react-native-async-storage/async-storage'
import type { WeightUnit } from '@/utils/plates'

interface MarkInputState {
  /** Última unidad de peso usada, para ejercicios nuevos. */
  unit: WeightUnit
  /** Unidad elegida en cada ejercicio: cada máquina puede usar la suya. */
  units: Record<string, WeightUnit>
  setUnit: (exerciseName: string, unit: WeightUnit) => void
  /** Barra elegida en cada ejercicio (posición en BARS), por nombre. */
  bars: Record<string, number>
  setBar: (exerciseName: string, index: number) => void
  /** Ejercicios que la persona hace en escalera, por nombre. */
  ladderModes: Record<string, boolean>
  setLadderMode: (exerciseName: string, ladder: boolean) => void
  /** Escalera a medias, para no perderla si se cierra la ventana. */
  ladders: Record<string, LadderProgress>
  setLadder: (exerciseName: string, progress: LadderProgress | null) => void
}

export interface LadderProgress {
  /** Escalones completados. */
  done: number
  /** Momento en que acaba el descanso. */
  restUntil: number
  updatedAt: number
}

/** Preferencias al registrar marcas, para no volver a elegirlas cada vez. */
export const useMarkInputStore = create<MarkInputState>()(
  persist(
    (set) => ({
      unit: 'kg',
      units: {},
      setUnit: (exerciseName, unit) => set((s) => ({ unit, units: { ...s.units, [exerciseName]: unit } })),
      bars: {},
      setBar: (exerciseName, index) => set((s) => ({ bars: { ...s.bars, [exerciseName]: index } })),
      ladderModes: {},
      setLadderMode: (exerciseName, ladder) =>
        set((s) => ({ ladderModes: { ...s.ladderModes, [exerciseName]: ladder } })),
      ladders: {},
      setLadder: (exerciseName, progress) =>
        set((s) => {
          const ladders = { ...s.ladders }
          if (progress) ladders[exerciseName] = progress
          else delete ladders[exerciseName]
          return { ladders }
        }),
    }),
    { name: 'mark-input-storage', storage: createJSONStorage(() => AsyncStorage) },
  ),
)
