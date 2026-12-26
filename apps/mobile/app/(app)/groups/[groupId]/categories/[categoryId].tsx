import { useState } from 'react'
import { View, Text, FlatList, TouchableOpacity, RefreshControl } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useLocalSearchParams } from 'expo-router'
import { useQuery } from '@apollo/client'
import { useTheme } from '@/theme/ThemeProvider'
import { GROUP_QUERY } from '@/graphql'
import { CreateExerciseModal } from '@/components/exercises/CreateExerciseModal'
import { ExerciseRow } from '@/components/exercises/ExerciseRow'
import ScreenHeader from '@/components/ui/ScreenHeader'

export default function CategoryExercisesScreen() {
  const { colors } = useTheme()
  const { groupId, categoryId } = useLocalSearchParams<{ groupId: string; categoryId: string }>()
  const { data: groupData, loading, refetch } = useQuery(GROUP_QUERY, {
    variables: { id: groupId },
  })
  const [showCreateModal, setShowCreateModal] = useState(false)

  const category = groupData?.group?.categories?.find((c: any) => c.id === categoryId)
  const exercises: any[] = groupData?.group?.exercises || []
  const categoryExercises = exercises.filter((e: any) => e.categoryId === categoryId)


  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScreenHeader
        title={category?.name || 'Categoría'}
        showBack
        fallbackHref={`/(app)/groups/${groupId}`}
      />

      <FlatList
        data={categoryExercises}
        keyExtractor={(item: any) => item.id}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={refetch} tintColor={colors.primary} />}
        contentContainerStyle={{ paddingBottom: 120 }}
        ListHeaderComponent={
          <View>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 4, paddingBottom: 12 }}>
              <Text style={{ color: colors.textSecondary, fontSize: 14 }}>
                {categoryExercises.length} {categoryExercises.length === 1 ? 'ejercicio' : 'ejercicios'}
              </Text>
              <TouchableOpacity
                onPress={() => setShowCreateModal(true)}
                accessibilityRole="button"
                accessibilityLabel="Crear ejercicio en esta categoría"
                style={{ minHeight: 44, borderRadius: 24, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.primary }}
              >
                <Ionicons name="add" size={20} color={colors.onColor} />
                <Text style={{ color: colors.onColor, fontWeight: '600', fontSize: 15 }}>Crear</Text>
              </TouchableOpacity>
            </View>
          </View>
        }
        ListEmptyComponent={
          <View style={{ padding: 16 }}>
            <View style={{ backgroundColor: colors.surface, borderRadius: 16, padding: 24, alignItems: 'center', borderWidth: 1, borderColor: colors.border }}>
              <Ionicons name="folder-open-outline" size={40} color={colors.textSecondary} />
              <Text style={{ color: colors.textSecondary, textAlign: 'center', marginTop: 12, marginBottom: 4 }}>
                No hay ejercicios en esta categoría
              </Text>
              <Text style={{ color: colors.textSecondary, textAlign: 'center', fontSize: 13 }}>
                Crea el primero con el botón de arriba
              </Text>
            </View>
          </View>
        }
        renderItem={({ item }: { item: any }) => <ExerciseRow groupId={groupId!} exercise={item} />}
      />

      <CreateExerciseModal
        visible={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        groupId={groupId!}
        fixedCategory={{ id: categoryId!, name: category?.name }}
      />
    </View>
  )
}
