import { useQuery } from '@apollo/client'
import { ActivityIndicator, Text, View } from 'react-native'
import { Avatar } from '@/components/ui/Avatar'
import { LADDER_RANKING_QUERY } from '@/graphql/ladder'
import { useAuth } from '@/hooks/useAuth'
import { useTheme } from '@/theme/ThemeProvider'
import { formatNumber } from '@/utils/format'
import { ladderReps } from '@/utils/ladder'

export function LadderRanking({ exerciseId }: { exerciseId: string }) {
  const { colors } = useTheme()
  const { user } = useAuth()
  const { data, loading, error } = useQuery(LADDER_RANKING_QUERY, {
    variables: { exerciseId },
    fetchPolicy: 'cache-and-network',
  })
  const marks = data?.ladderRanking ?? []

  if (loading && !data) return <ActivityIndicator color={colors.primary} style={{ marginTop: 24 }} />
  if (!marks.length) {
    return (
      <Text style={{ color: colors.textSecondary, fontSize: 15, textAlign: 'center', padding: 24 }}>
        {error ? 'No se pudo cargar el ranking de escalera' : 'Nadie ha registrado una escalera todavía'}
      </Text>
    )
  }

  return (
    <View style={{ paddingHorizontal: 16, gap: 8 }}>
      <Text style={{ color: colors.text, fontSize: 18, fontWeight: '600' }}>Ranking de escalera ({marks.length})</Text>
      {marks.map((mark: any, index: number) => (
        <View
          key={mark.id}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 12,
            padding: 12,
            borderRadius: 16,
            borderWidth: mark.user.id === user?.id ? 2 : 1,
            borderColor: mark.user.id === user?.id ? colors.primaryText : colors.border,
            backgroundColor: colors.surface,
          }}
        >
          <Text style={{ width: 24, color: colors.textSecondary, fontSize: 16, fontWeight: '800' }}>{index + 1}</Text>
          <Avatar name={mark.user.name} avatarUrl={mark.user.avatarUrl} size={36} />
          <View style={{ flex: 1 }}>
            <Text numberOfLines={1} style={{ color: colors.text, fontSize: 15, fontWeight: '600' }}>{mark.user.name}</Text>
            <Text style={{ color: colors.textSecondary, fontSize: 13 }}>
              Hasta {mark.topStep} · {ladderReps(mark.topStep)} reps{mark.weight ? ` × ${formatNumber(mark.weight)} kg` : ''}
            </Text>
          </View>
          <Text style={{ color: colors.text, fontSize: 18, fontWeight: '800' }}>
            {formatNumber(mark.value, 0)} {mark.weight ? 'pts' : 'reps'}
          </Text>
        </View>
      ))}
    </View>
  )
}
