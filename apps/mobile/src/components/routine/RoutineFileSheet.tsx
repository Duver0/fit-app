import { useState } from 'react'
import { View, Text, TextInput, TouchableOpacity, Platform, Share } from 'react-native'
import { useApolloClient, useMutation } from '@apollo/client'
import { Ionicons } from '@expo/vector-icons'
import BottomSheetModal from '@/components/ui/BottomSheetModal'
import { useTheme } from '@/theme/ThemeProvider'
import { IMPORT_ROUTINE_MUTATION, MY_EXERCISES_FOR_ROUTINE_QUERY, MY_ROUTINE_DAYS_QUERY } from '@/graphql'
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
  const [importRoutine, { loading: saving }] = useMutation(IMPORT_ROUTINE_MUTATION, { onError: () => {} })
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
      if (next.days.length === 0) {
        throw new Error(`Ningún ejercicio coincide con los de tus grupos: ${next.missing.join(', ')}`)
      }
      setPlan(next)
    })

  const onPickFile = async () => {
    const text = await pickTextFile()
    if (text !== null) await review(text)
  }

  const onConfirm = async () => {
    if (!plan) return
    const { data, errors } = await importRoutine({
      variables: { days: plan.days },
      refetchQueries: ['MyRoutineDays', 'RoutineDay'],
    })
    if (!data?.importRoutine) {
      setMessage({ text: errors?.[0]?.message ?? 'No se pudo importar. Intenta de nuevo.', error: true })
      return
    }
    setPlan(null)
    setPasted('')
    setMessage({ text: 'Rutina importada.' })
  }

  const button = (label: string, icon: keyof typeof Ionicons.glyphMap, onPress: () => void, primary = false) => (
    <TouchableOpacity
      onPress={onPress}
      disabled={busy || saving}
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
        opacity: busy || saving ? 0.6 : 1,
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
              Estos días se reemplazan. Los demás y tus marcas no cambian.
            </Text>
            {plan.missing.length > 0 && (
              <Text style={{ color: colors.errorText, fontSize: 13 }}>
                No están en tus grupos y se omiten: {plan.missing.join(', ')}
              </Text>
            )}
            {button(saving ? 'Importando…' : 'Importar rutina', 'checkmark', onConfirm, true)}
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
