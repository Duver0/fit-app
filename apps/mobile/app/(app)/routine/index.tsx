import { useState, useCallback } from 'react'
import { View, Text, ScrollView, RefreshControl, TouchableOpacity } from 'react-native'
import { router } from 'expo-router'
import { useQuery } from '@apollo/client'
import { Ionicons } from '@expo/vector-icons'
import { useTheme } from '@/theme/ThemeProvider'
import { MY_ROUTINE_DAYS_QUERY } from '@/graphql'
import ScreenHeader from '@/components/ui/ScreenHeader'
import { Skeleton } from '@/components/ui/Skeleton'
import { ErrorState } from '@/components/ui/ErrorState'
import { AvatarStack } from '@/components/ui/AvatarStack'
import { RoutineFileSheet } from '@/components/routine/RoutineFileSheet'
import { DAY_NAMES, DayOfWeek, getTodayDayOfWeek } from '@/utils/dayHelpers'

interface RoutineExercise {
  id: string
  name: string
  imageUrl?: string | null
}

interface RoutineDay {
  id: string
  dayOfWeek: number
  name?: string | null
  exercises: Array<{ exercise: RoutineExercise }>
}

const WEEK: DayOfWeek[] = [0, 1, 2, 3, 4, 5, 6]

function countLabel(count: number): string {
  return `${count} ${count === 1 ? 'ejercicio' : 'ejercicios'}`
}

export default function RoutineIndexScreen() {
  const { colors } = useTheme()
  const { data, loading, error, refetch } = useQuery(MY_ROUTINE_DAYS_QUERY)
  const [refreshing, setRefreshing] = useState(false)
  const [filesOpen, setFilesOpen] = useState(false)

  const onRefresh = useCallback(async () => {
    setRefreshing(true)
    try {
      await refetch()
    } finally {
      setRefreshing(false)
    }
  }, [refetch])

  if (loading && !data) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <ScreenHeader title="Mi rutina" showBack={false} />
        <View style={{ padding: 16, gap: 10 }}>
          <Skeleton height={150} borderRadius={20} />
          {WEEK.map((day) => (
            <Skeleton key={day} height={64} borderRadius={14} />
          ))}
        </View>
      </View>
    )
  }

  // Si ya hay datos, un fallo al refrescar no debe ocultar la rutina.
  if (error && !data) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <ScreenHeader title="Mi rutina" showBack={false} />
        <ErrorState message={error.message || 'Error al cargar la rutina'} onRetry={() => refetch()} />
      </View>
    )
  }

  const byDay = new Map<number, { name?: string | null; exercises: RoutineExercise[] }>()
  for (const day of (data?.myRoutineDays ?? []) as RoutineDay[]) {
    byDay.set(day.dayOfWeek, {
      name: day.name,
      exercises: day.exercises?.map((e) => e.exercise).filter(Boolean) ?? [],
    })
  }

  const openDay = (day: DayOfWeek) => router.push(`/(app)/routine/${day}`)

  const today = getTodayDayOfWeek()
  const todayName = byDay.get(today)?.name
  const todayExercises = byDay.get(today)?.exercises ?? []

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScreenHeader
        title="Mi rutina"
        showBack={false}
        rightAction={
          <TouchableOpacity
            onPress={() => setFilesOpen(true)}
            accessibilityRole="button"
            accessibilityLabel="Exportar e importar rutina"
            style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}
          >
            <Ionicons name="swap-vertical" size={24} color={colors.text} />
          </TouchableOpacity>
        }
      />

      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        {/* Hoy: lo que se busca al abrir la app en el gimnasio */}
        <View
          style={{
            backgroundColor: colors.surface,
            borderRadius: 20,
            borderWidth: 2,
            borderColor: colors.primary,
            padding: 16,
            marginBottom: 24,
          }}
        >
          <Text style={{ color: colors.primaryText, fontSize: 14, fontWeight: '700' }}>
            Hoy, {DAY_NAMES[today].toLowerCase()}
          </Text>
          <Text style={{ color: colors.text, fontSize: 22, fontWeight: '700', marginTop: 2 }}>
            {todayExercises.length > 0 ? todayName || countLabel(todayExercises.length) : 'Descanso'}
          </Text>
          {todayExercises.length > 0 && (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 10 }}>
              <AvatarStack exercises={todayExercises} maxVisible={4} size={36} />
              {todayName ? (
                <Text style={{ color: colors.textSecondary, fontSize: 14 }}>
                  {countLabel(todayExercises.length)}
                </Text>
              ) : null}
            </View>
          )}
          <TouchableOpacity
            onPress={() => openDay(today)}
            accessibilityRole="button"
            style={{
              backgroundColor: colors.primary,
              borderRadius: 24,
              minHeight: 48,
              alignItems: 'center',
              justifyContent: 'center',
              marginTop: 14,
            }}
          >
            <Text style={{ color: colors.onColor, fontSize: 16, fontWeight: '600' }}>
              {todayExercises.length > 0 ? 'Ver rutina de hoy' : 'Agregar ejercicios'}
            </Text>
          </TouchableOpacity>
        </View>

        <Text style={{ color: colors.text, fontSize: 18, fontWeight: '600', marginBottom: 10 }}>Semana</Text>

        {WEEK.map((day) => {
          const exercises = byDay.get(day)?.exercises ?? []
          const name = byDay.get(day)?.name
          const hasExercises = exercises.length > 0
          const detail = hasExercises
            ? [name, countLabel(exercises.length)].filter(Boolean).join(' · ')
            : 'Descanso'
          return (
            <TouchableOpacity
              key={day}
              onPress={() => openDay(day)}
              accessibilityRole="button"
              accessibilityLabel={`${DAY_NAMES[day]}${day === today ? ', hoy' : ''}, ${detail}`}
              activeOpacity={0.7}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                minHeight: 64,
                paddingHorizontal: 14,
                paddingVertical: 10,
                marginBottom: 8,
                borderRadius: 14,
                borderWidth: 1,
                borderColor: day === today ? colors.primary : colors.border,
                backgroundColor: hasExercises ? colors.surface : 'transparent',
              }}
            >
              <View style={{ flex: 1, minWidth: 0, marginRight: 10 }}>
                <Text style={{ color: colors.text, fontSize: 16, fontWeight: '600' }}>{DAY_NAMES[day]}</Text>
                <Text numberOfLines={1} style={{ color: colors.textSecondary, fontSize: 13, marginTop: 2 }}>
                  {detail}
                </Text>
              </View>
              {hasExercises ? (
                <View>
                  <AvatarStack exercises={exercises} maxVisible={3} size={28} />
                </View>
              ) : (
                <Ionicons name="moon-outline" size={20} color={colors.textSecondary} />
              )}
              <Ionicons
                name="chevron-forward"
                size={18}
                color={colors.textSecondary}
                style={{ marginLeft: 8 }}
              />
            </TouchableOpacity>
          )
        })}
      </ScrollView>

      <RoutineFileSheet visible={filesOpen} onClose={() => setFilesOpen(false)} />
    </View>
  )
}
