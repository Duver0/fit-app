import { View, ScrollView } from 'react-native'
import { Skeleton } from '@/components/ui/Skeleton'

export function ExerciseDetailSkeleton() {
  return (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={{ paddingBottom: 100 }}
      showsVerticalScrollIndicator={false}
    >
      {/* Imagen del ejercicio */}
      <View style={{ padding: 16, alignItems: 'center' }}>
        <Skeleton width={120} height={120} borderRadius={24} style={{ marginBottom: 16 }} />
      </View>

      {/* Tu marca */}
      <View style={{ paddingHorizontal: 16, marginBottom: 12 }}>
        <Skeleton width="100%" height={56} borderRadius={12} />
      </View>

      {/* Top 3 destacado */}
      <View style={{ paddingHorizontal: 16, marginBottom: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 }}>
          <Skeleton width={22} height={22} borderRadius={6} />
          <Skeleton width={150} height={18} borderRadius={4} />
        </View>
        <Skeleton width="100%" height={140} borderRadius={16} />
      </View>

      {/* Ranking completo header */}
      <View style={{ paddingHorizontal: 16, marginBottom: 8, marginTop: 4 }}>
        <Skeleton width={160} height={18} borderRadius={4} />
      </View>

      {/* Filas de ranking */}
      <View style={{ paddingHorizontal: 16, gap: 12, marginTop: 8 }}>
        <Skeleton width="100%" height={64} borderRadius={12} />
        <Skeleton width="100%" height={64} borderRadius={12} />
        <Skeleton width="100%" height={64} borderRadius={12} />
      </View>
    </ScrollView>
  )
}
