import { useQuery } from '@apollo/client'
import { LADDER_RANKING_QUERY } from '@/graphql/ladder'
import { useAuth } from '@/hooks/useAuth'
import { useMarkInputStore } from '@/stores/markInputStore'

/** Si este ejercicio se hace en escalera y, en ese caso, tu marca. */
export function useLadderMark(exercise: { id: string; name: string; unit: string }) {
  const repsUnit = exercise.unit === 'REPS' || exercise.unit === 'REPS_AND_WEIGHT'
  const ladder = useMarkInputStore((s) => repsUnit && !!s.ladderModes[exercise.name])
  const { user } = useAuth()
  const { data } = useQuery(LADDER_RANKING_QUERY, { variables: { exerciseId: exercise.id }, skip: !ladder })
  const mark = ladder ? data?.ladderRanking.find((m: any) => m.user.id === user?.id) : undefined
  return { ladder, mark }
}
