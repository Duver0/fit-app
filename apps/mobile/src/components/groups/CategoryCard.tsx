import { View, Text, TouchableOpacity } from 'react-native'
import { router } from 'expo-router'
import ImageWithFallback from '@/components/ui/ImageWithFallback'
import { getImageUrl } from '@/lib/api'
import { useTheme } from '@/theme/ThemeProvider'

interface CategoryCardProps {
  groupId: string
  category: any
  /** Ejercicios que pertenecen a esta categoría. */
  exercises: any[]
  /** Ancho de la tarjeta en píxeles. */
  size: number
}

export function CategoryCard({ groupId, category, exercises, size }: CategoryCardProps) {
  const { colors } = useTheme()

  // Available content width inside the card (padding 12 + border 2 each side)
  const cardContentWidth = size - 12 * 2 - 2 * 2
  // Sub-icon size: 2 per row with 4px gap
  const subIconSize = Math.floor((cardContentWidth - 4) / 2)

  const renderSubIcon = (ex: any, iconSize: number) => {
    const initials = ex.name.charAt(0).toUpperCase()
    return (
      <View
        key={ex.id}
        style={{
          width: iconSize,
          height: iconSize,
          borderRadius: 6,
          backgroundColor: colors.background,
          justifyContent: 'center',
          alignItems: 'center',
          overflow: 'hidden',
        }}
      >
        <ImageWithFallback
          source={{ uri: getImageUrl(ex.imageUrl) }}
          style={{ width: iconSize, height: iconSize, borderRadius: 6 }}
          resizeMode="cover"
          fallback={<Text style={{ fontSize: iconSize * 0.45, fontWeight: '700', color: colors.primaryText }}>{initials}</Text>}
        />
      </View>
    )
  }

  const previewExercises = exercises.slice(0, 4)
  const gridSize = subIconSize * 2 + 4 // 2 columns + gap

  return (
    <TouchableOpacity
      onPress={() => router.push(`/(app)/groups/${groupId}/categories/${category.id}`)}
      activeOpacity={0.7}
      style={{
        width: size,
        borderRadius: 20,
        backgroundColor: colors.surface,
        borderWidth: 2,
        borderColor: colors.border,
        padding: 12,
      }}
    >
      {/* 2x2 miniature grid centered */}
      <View style={{
        flexDirection: 'row', flexWrap: 'wrap', gap: 4,
        width: gridSize, height: gridSize,
        alignSelf: 'center',
      }}>
        {previewExercises.map(ex => renderSubIcon(ex, subIconSize))}
        {/* Fill remaining slots if less than 4 exercises */}
        {Array.from({ length: Math.max(0, 4 - previewExercises.length) }).map((_, i) => (
          <View
            key={`empty-${i}`}
            style={{
              width: subIconSize,
              height: subIconSize,
              borderRadius: 6,
              backgroundColor: colors.background,
              opacity: 0.4,
            }}
          />
        ))}
      </View>

      {/* Category name centered below grid */}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 10 }}>
        <Text
          numberOfLines={1}
          style={{
            color: colors.text,
            fontSize: 15,
            fontWeight: '600',
            flexShrink: 1,
          }}
        >
          {category.name}
        </Text>
        <View style={{
          backgroundColor: colors.primary + '20',
          borderRadius: 8, paddingHorizontal: 6, paddingVertical: 2,
          marginLeft: 6,
        }}>
          <Text style={{ color: colors.primaryText, fontSize: 13, fontWeight: '600' }}>
            {exercises.length}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  )
}
