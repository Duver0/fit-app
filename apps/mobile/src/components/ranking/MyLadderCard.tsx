import { useQuery } from '@apollo/client'
import { Text, TouchableOpacity, View } from 'react-native'
import { LADDER_RANKING_QUERY } from '@/graphql/ladder'
import { useAuth } from '@/hooks/useAuth'
import { useTheme } from '@/theme/ThemeProvider'
import { formatNumber } from '@/utils/format'
import { ladderReps } from '@/utils/ladder'

/** Tu escalera actual: hasta dónde llegaste y cuánto suma. */
export function MyLadderCard({ exerciseId, onPress }: { exerciseId: string; onPress: () => void }) {
  const { colors } = useTheme()
  const { user } = useAuth()
  const { data } = useQuery(LADDER_RANKING_QUERY, { variables: { exerciseId } })
  const mine = data?.ladderRanking.find((mark: any) => mark.user.id === user?.id)

  return (
    <TouchableOpacity
      onPress={onPress}
      accessibilityRole="button"
      style={{ backgroundColor: colors.surface, borderRadius: 16, padding: 14, borderWidth: 1, borderColor: colors.border, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}
    >
      <View style={{ flex: 1, marginRight: 12 }}>
        <Text style={{ color: colors.textSecondary, fontSize: 13 }}>
          {mine ? `Tu escalera · hasta ${mine.topStep}` : 'Tu escalera'}
        </Text>
        <Text style={{ color: colors.text, fontSize: 20, fontWeight: '700', marginTop: 2 }}>
          {mine
            ? `${ladderReps(mine.topStep)} reps en total${mine.weight ? ` · ${formatNumber(mine.value, 0)} pts` : ''}`
            : 'Sin registrar'}
        </Text>
      </View>
      <View style={{ backgroundColor: colors.primary, borderRadius: 24, minHeight: 44, paddingHorizontal: 16, justifyContent: 'center' }}>
        <Text style={{ color: colors.onColor, fontWeight: '600', fontSize: 15 }}>{mine ? 'Actualizar' : 'Registrar'}</Text>
      </View>
    </TouchableOpacity>
  )
}
