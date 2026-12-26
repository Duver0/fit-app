import { View, Text, TouchableOpacity, ViewStyle } from 'react-native'
import { useTheme } from '../../theme/ThemeProvider'
import { Ionicons } from '@expo/vector-icons'
import { formatNumber } from '../../utils/format'
import { getImageUrl } from '../../lib/api'
import ImageWithFallback from '../ui/ImageWithFallback'

const UNIT_LABELS: Record<string, string> = {
  KG: 'kg',
  REPS: 'reps',
  MIN: 'min',
  SEC: 'seg',
  M: 'm',
}

interface RankingRowProps {
  rank: number
  name: string
  value: number
  avatarUrl?: string | null
  isMine?: boolean
  /** Unidad del ejercicio (KG, REPS, REPS_AND_WEIGHT, MIN, SEC, M) */
  unit?: string
  /** Para unidades compuestas (REPS_AND_WEIGHT) */
  reps?: number | null
  weight?: number | null
  /** Abre las disputas de la marca (ver, votar o crear una) */
  onViewDisputes?: () => void
  style?: ViewStyle
}

export function RankingRow({
  rank,
  name,
  value,
  avatarUrl,
  isMine = false,
  unit,
  reps,
  weight,
  onViewDisputes,
  style,
}: RankingRowProps) {
  const { colors } = useTheme()

  return (
    <View
      style={[
        {
          backgroundColor: isMine ? colors.primary + '18' : colors.surface,
          borderRadius: 12,
          padding: 12,
          marginBottom: 8,
          borderWidth: 1,
          borderColor: isMine ? colors.primary + '40' : colors.border,
          flexDirection: 'row',
          alignItems: 'center',
        },
        style,
      ]}
    >
      {/* Rank */}
      <View style={{ width: 36, alignItems: 'center' }}>
        <Text
          style={{
            color: rank <= 3 ? colors.primaryText : colors.textSecondary,
            fontWeight: '600',
            fontSize: 14,
          }}
        >
          #{rank}
        </Text>
      </View>

      {/* Avatar */}
      <ImageWithFallback
        source={{ uri: getImageUrl(avatarUrl) }}
        style={{
          width: 32,
          height: 32,
          borderRadius: 16,
          marginHorizontal: 8,
        }}
        fallback={
          <View
            style={{
              width: 32,
              height: 32,
              borderRadius: 16,
              backgroundColor: colors.accent,
              justifyContent: 'center',
              alignItems: 'center',
              marginHorizontal: 8,
            }}
          >
            <Text style={{ color: colors.onColor, fontWeight: '600', fontSize: 14 }}>
              {name.charAt(0).toUpperCase()}
            </Text>
          </View>
        }
      />

      {/* Name */}
      <View style={{ flex: 1 }}>
        <Text
          style={{
            color: colors.text,
            fontWeight: isMine ? '700' : '500',
          }}
          numberOfLines={1}
        >
          {name}
        </Text>
        {isMine && (
          <Text style={{ color: colors.primaryText, fontSize: 11, fontWeight: '500' }}>
            Tú
          </Text>
        )}
      </View>

      {/* Value — detalle completo aquí (es la fuente de verdad) */}
      <View style={{ alignItems: 'flex-end', marginRight: 8 }}>
        {reps != null && weight != null ? (
          <>
            <Text style={{ color: colors.text, fontSize: 16, fontWeight: '700' }}>
              {reps} × {formatNumber(weight)} kg
            </Text>
            <Text style={{ color: colors.textSecondary, fontSize: 12 }}>
              {formatNumber(value)} pts
            </Text>
          </>
        ) : (
          <Text style={{ color: colors.text, fontSize: 16, fontWeight: '700' }}>
            {formatNumber(value)} {UNIT_LABELS[unit || ''] || ''}
          </Text>
        )}
      </View>

      {onViewDisputes && (
        <TouchableOpacity
          onPress={onViewDisputes}
          accessibilityRole="button"
          accessibilityLabel={`Disputas de la marca de ${name}`}
          style={{ width: 44, height: 44, marginRight: -8, alignItems: 'center', justifyContent: 'center' }}
          activeOpacity={0.7}
        >
          <Ionicons name="flag-outline" size={18} color={colors.textSecondary} />
        </TouchableOpacity>
      )}
    </View>
  )
}
