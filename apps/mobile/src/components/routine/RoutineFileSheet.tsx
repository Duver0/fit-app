import { useState } from 'react'
import { View, Text, TextInput, TouchableOpacity, Platform, Share } from 'react-native'
import { useApolloClient, useMutation } from '@apollo/client'
import { Ionicons } from '@expo/vector-icons'
import BottomSheetModal from '@/components/ui/BottomSheetModal'
import { SettingToggle } from '@/components/ui/SettingToggle'
import { useTheme } from '@/theme/ThemeProvider'
import { CREATE_EXERCISE_MUTATION, IMPORT_ROUTINE_MUTATION, UPSERT_PERFORMANCE_MUTATION, MY_EXERCISES_FOR_ROUTINE_QUERY, MY_ROUTINE_DAYS_QUERY } from '@/graphql'
import { DAY_LIST } from '@/utils/dayHelpers'
import { buildRoutineFile, parseRoutineFile, ImportPlan, LibraryExercise } from '@/utils/routineFile'
import { pickTextFile, saveTextFile } from '@/lib/textFile'

interface RoutineFileSheetProps {
  visible: boolean
  onClose: () => void
}

export function RoutineFileSheet({ visible, onClose }: RoutineFileSheetProps) {
  const { colors } = useTheme()
  const client = useApolloClient()
  const [importRoutine] = useMutation(IMPORT_ROUTINE_MUTATION, { onError: () => {} })
  const [createExercise] = useMutation(CREATE_EXERCISE_MUTATION, { onError: () => {} })
  const [upsertPerformance] = useMutation(UPSERT_PERFORMANCE_MUTATION, { onError: () => {} })
  const [keepMarks, setKeepMarks] = useState(true)
  const [pasted, setPasted] = useState('')
  const [plan, setPlan] = useState<ImportPlan | null>(null)
  const [message, setMessage] = useState<{ text: string; error?: boolean } | null>(null)
  const [busy, setBusy] = useState(false)

  const close = () => {
    setPasted('')
    setPlan(null)
    setMessage(null)
    onClose()
  }

  const fetchData = async <T,>(query: typeof MY_ROUTINE_DAYS_QUERY, field: string): Promise<T> => {
    const { data } = await client.query({ query, fetchPolicy: 'network-only' })
    return data[field] as T
  }
  const fetchLibrary = () =>
    fetchData<LibraryExercise[]>(MY_EXERCISES_FOR_ROUTINE_QUERY, 'myExercisesForRoutine')

  const run = async (task: () => Promise<void>) => {
    setBusy(true)
    setMessage(null)
    try {
      await task()
    } catch (error) {
      setMessage({ text: (error as Error).message, error: true })
    } finally {
      setBusy(false)
    }
  }

  const onExport = () =>
    run(async () => {
      const [days, library] = await Promise.all([
        fetchData<any[]>(MY_ROUTINE_DAYS_QUERY, 'myRoutineDays'),
        fetchLibrary(),
      ])
      const content = buildRoutineFile(days, library)
      if (Platform.OS === 'web') await saveTextFile('mi-rutina.json', content)
      else await Share.share({ message: content })
    })

  const review = (text: string) =>
    run(async () => {
      const next = parseRoutineFile(text, await fetchLibrary())
      if (next.days.length === 0) throw new Error('El archivo no trae ejercicios.')
      setKeepMarks(true)
      setPlan(next)
    })

  const onPickFile = async () => {
    const text = await pickTextFile()
    if (text !== null) await review(text)
  }

  const onConfirm = () =>
    run(async () => {
      if (!plan) return
      // Primero se crean los que no tienes (sin grupo; la API les pone imagen).
      // Si algo falla, al reintentar ya se reconocen y no se duplican.
      const ids = new Map<string, string>()
      for (const { key, ...input } of plan.newExercises) {
        const { name } = input
        const { data, errors } = await createExercise({ variables: { input } })
        if (!data?.createExercise) {
          throw new Error(errors?.[0]?.message ?? `No se pudo crear "${name}". Intenta de nuevo.`)
        }
        ids.set(key, data.createExercise.id)
      }
      const days = plan.days.map((day) => ({
        ...day,
        exerciseIds: day.exerciseIds.map((id) => ids.get(id) ?? id),
      }))
      const { data, errors } = await importRoutine({
        variables: { days },
        refetchQueries: ['MyRoutineDays', 'RoutineDay', 'MyExercisesForRoutine'],
      })
      if (!data?.importRoutine) {
        throw new Error(errors?.[0]?.message ?? 'No se pudo importar. Intenta de nuevo.')
      }
      if (!keepMarks) {
        for (const [key, mark] of Object.entries(plan.marks)) {
          const saved = await upsertPerformance({
            variables: { input: { exerciseId: ids.get(key) ?? key, ...mark } },
            refetchQueries: ['MyRoutineDays', 'RoutineDay', 'MyExercisesForRoutine'],
          })
          if (!saved.data?.upsertPerformance) {
            throw new Error('La rutina se importó, pero faltaron pesos. Toca «Importar rutina» otra vez.')
          }
        }
      }
      setPlan(null)
      setPasted('')
      setMessage({ text: 'Rutina importada.' })
    })

  const button = (label: string, icon: keyof typeof Ionicons.glyphMap, onPress: () => void, primary = false) => (
    <TouchableOpacity
      onPress={onPress}
      disabled={busy}
      accessibilityRole="button"
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        minHeight: 48,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: primary ? colors.primary : colors.border,
        backgroundColor: primary ? colors.primary : 'transparent',
        opacity: busy ? 0.6 : 1,
      }}
    >
      <Ionicons name={icon} size={20} color={primary ? colors.onColor : colors.text} />
      <Text style={{ color: primary ? colors.onColor : colors.text, fontSize: 16, fontWeight: '600' }}>{label}</Text>
    </TouchableOpacity>
  )

  return (
    <BottomSheetModal visible={visible} onClose={close}>
      <View style={{ gap: 12 }}>
        <Text style={{ color: colors.text, fontSize: 18, fontWeight: '700' }}>
          {plan ? 'Revisa antes de importar' : 'Exportar e importar'}
        </Text>

        {plan ? (
          <>
            {plan.days.map((day) => (
              <Text key={day.dayOfWeek} style={{ color: colors.text, fontSize: 15 }}>
                {DAY_LIST[day.dayOfWeek]}
                {day.name ? ` · ${day.name}` : ''}: {day.exerciseIds.length}{' '}
                {day.exerciseIds.length === 1 ? 'ejercicio' : 'ejercicios'}
              </Text>
            ))}
            <Text style={{ color: colors.textSecondary, fontSize: 13 }}>
              Estos días se reemplazan. Los demás no cambian.
            </Text>
            {Object.keys(plan.marks).length > 0 && (
              <SettingToggle
                label="Conservar mis pesos"
                hint={
                  keepMarks
                    ? 'Tus marcas no cambian y lo nuevo queda en cero.'
                    : `Se usan las marcas del archivo (${Object.keys(plan.marks).length}), también en los rankings de tus grupos.`
                }
                value={keepMarks}
                onToggle={() => setKeepMarks((v) => !v)}
              />
            )}
            {plan.newExercises.length > 0 && (
              <Text style={{ color: colors.text, fontSize: 13 }}>
                Se crean sin grupo: {plan.newExercises.map((e) => e.name).join(', ')}
              </Text>
            )}
            {button(busy ? 'Importando…' : 'Importar rutina', 'checkmark', onConfirm, true)}
            {button('Cancelar', 'close', () => setPlan(null))}
          </>
        ) : (
          <>
            {button('Descargar mi rutina y ejercicios', 'download-outline', onExport, true)}
            {Platform.OS === 'web' && button('Importar desde un archivo', 'document-outline', onPickFile)}
            <TextInput
              value={pasted}
              onChangeText={setPasted}
              placeholder="O pega aquí el contenido del archivo"
              placeholderTextColor={colors.textSecondary}
              accessibilityLabel="Contenido de la rutina"
              multiline
              autoCapitalize="none"
              autoCorrect={false}
              style={{
                height: 96,
                borderWidth: 1,
                borderColor: colors.border,
                borderRadius: 12,
                padding: 12,
                // 16 px evita que el iPhone haga zoom al escribir.
                fontSize: 16,
                color: colors.text,
                textAlignVertical: 'top',
              }}
            />
            {pasted.trim() !== '' && button('Revisar texto pegado', 'clipboard-outline', () => review(pasted))}
          </>
        )}

        {message && (
          <Text
            accessibilityLiveRegion="polite"
            style={{ color: message.error ? colors.errorText : colors.primaryText, fontSize: 14 }}
          >
            {message.text}
          </Text>
        )}
      </View>
    </BottomSheetModal>
  )
}
