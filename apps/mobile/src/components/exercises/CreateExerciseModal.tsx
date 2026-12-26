import { useState } from 'react'
import { View, Text, TextInput, TouchableOpacity } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useMutation } from '@apollo/client'
import BottomSheetModal from '@/components/ui/BottomSheetModal'
import { UNITS, UNIT_LABELS } from '@/constants/units'
import {
  CREATE_EXERCISE_CATEGORY_MUTATION,
  CREATE_EXERCISE_MUTATION,
  EXERCISES_QUERY,
  GROUP_QUERY,
} from '@/graphql'
import { showErrorToast, showSuccessToast } from '@/lib/toast'
import { useTheme } from '@/theme/ThemeProvider'

interface CreateExerciseModalProps {
  visible: boolean
  onClose: () => void
  groupId: string
  /** Categorías entre las que se puede elegir. */
  categories?: any[]
  /** Crea el ejercicio en esta categoría, sin mostrar el selector. */
  fixedCategory?: { id: string; name: string }
}

export function CreateExerciseModal({ visible, onClose, groupId, categories = [], fixedCategory }: CreateExerciseModalProps) {
  const { colors } = useTheme()
  const [createExercise, { loading: creating }] = useMutation(CREATE_EXERCISE_MUTATION, {
    refetchQueries: [{ query: EXERCISES_QUERY, variables: { groupId } }, { query: GROUP_QUERY, variables: { id: groupId } }],
  })
  const [createCategory] = useMutation(CREATE_EXERCISE_CATEGORY_MUTATION, {
    refetchQueries: [{ query: GROUP_QUERY, variables: { id: groupId } }],
  })

  const [exerciseName, setExerciseName] = useState('')
  const [exerciseUnit, setExerciseUnit] = useState<string>('KG')
  const [exerciseCategoryId, setExerciseCategoryId] = useState<string | null>(null)
  const [showInlineCatCreate, setShowInlineCatCreate] = useState(false)
  const [catName, setCatName] = useState('')

  const handleClose = () => {
    onClose()
    setExerciseName('')
    setExerciseUnit('KG')
    setExerciseCategoryId(null)
    setShowInlineCatCreate(false)
    setCatName('')
  }

  const handleCreateExercise = async () => {
    if (!exerciseName.trim()) return
    try {
      const vars: any = { input: { groupId, name: exerciseName.trim(), unit: exerciseUnit } }
      const categoryId = fixedCategory?.id ?? exerciseCategoryId
      if (categoryId) vars.input.categoryId = categoryId
      const result = await createExercise({ variables: vars })
      if (result.errors?.[0]) {
        showErrorToast(result.errors[0].message)
        return
      }
      handleClose()
      showSuccessToast('Ejercicio creado')
    } catch (e: any) {
      const msg = e?.graphQLErrors?.[0]?.message || e?.message || 'Error de red'
      showErrorToast(msg)
    }
  }

  return (
    <BottomSheetModal visible={visible} onClose={handleClose}>
      <Text style={{ fontSize: 18, fontWeight: 'bold', color: colors.text, marginBottom: 16 }}>
        {fixedCategory ? `Crear ejercicio en "${fixedCategory.name}"` : 'Crear ejercicio'}
      </Text>

      <TextInput
        value={exerciseName}
        onChangeText={setExerciseName}
        placeholder={fixedCategory ? 'Nombre del ejercicio' : 'Nombre del ejercicio (ej: Press banca)'}
        placeholderTextColor={colors.textSecondary}
        style={{ backgroundColor: colors.background, color: colors.text, borderRadius: 12, padding: 16, marginBottom: 16, borderWidth: 1, borderColor: colors.border, fontSize: 16 }}
      />

      {/* Dentro de una categoría no hace falta elegirla */}
      {!fixedCategory && (
        <>
          <Text style={{ color: colors.textSecondary, fontSize: 13, marginBottom: 8 }}>Categoría (opcional)</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
            <TouchableOpacity
              onPress={() => setExerciseCategoryId(null)}
              style={{
                backgroundColor: !exerciseCategoryId ? colors.primary : colors.background,
                borderRadius: 12, paddingHorizontal: 16, paddingVertical: 10,
                borderWidth: 1, borderColor: !exerciseCategoryId ? colors.primary : colors.border,
              }}
            >
              <Text style={{ color: !exerciseCategoryId ? colors.onColor : colors.textSecondary, fontWeight: !exerciseCategoryId ? '600' : '400', fontSize: 13 }}>Sin categoría</Text>
            </TouchableOpacity>
            {categories.map((cat: any) => (
              <TouchableOpacity
                key={cat.id}
                onPress={() => setExerciseCategoryId(cat.id)}
                style={{
                  backgroundColor: exerciseCategoryId === cat.id ? colors.primary : colors.background,
                  borderRadius: 12, paddingHorizontal: 16, paddingVertical: 10,
                  borderWidth: 1, borderColor: exerciseCategoryId === cat.id ? colors.primary : colors.border,
                }}
              >
                <Text style={{ color: exerciseCategoryId === cat.id ? colors.onColor : colors.textSecondary, fontWeight: exerciseCategoryId === cat.id ? '600' : '400', fontSize: 13 }}>{cat.name}</Text>
              </TouchableOpacity>
            ))}
            {!showInlineCatCreate && (
              <TouchableOpacity
                onPress={() => setShowInlineCatCreate(true)}
                style={{
                  backgroundColor: colors.background,
                  borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10,
                  borderWidth: 1, borderColor: colors.border, borderStyle: 'dashed',
                  flexDirection: 'row', alignItems: 'center', gap: 4,
                }}
              >
                <Ionicons name="add" size={16} color={colors.primaryText} />
                <Text style={{ color: colors.primaryText, fontWeight: '600', fontSize: 13 }}>Nueva</Text>
              </TouchableOpacity>
            )}
          </View>
          {showInlineCatCreate && (
            <View style={{ marginBottom: 16, backgroundColor: colors.background, borderRadius: 12, padding: 12, borderWidth: 1, borderColor: colors.primary }}>
              <TextInput
                value={catName}
                onChangeText={setCatName}
                placeholder="Nombre de la categoría"
                placeholderTextColor={colors.textSecondary}
                style={{ backgroundColor: colors.surface, color: colors.text, borderRadius: 8, padding: 12, marginBottom: 8, borderWidth: 1, borderColor: colors.border, fontSize: 16 }}
                autoFocus
              />
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <TouchableOpacity
                  onPress={async () => {
                    if (!catName.trim()) return
                    try {
                      const res = await createCategory({ variables: { input: { groupId, name: catName.trim() } } })
                      const newCatId = res.data?.createExerciseCategory?.id
                      if (newCatId) setExerciseCategoryId(newCatId)
                      setCatName('')
                      setShowInlineCatCreate(false)
                    } catch (e: any) { showErrorToast(e?.graphQLErrors?.[0]?.message || e.message) }
                  }}
                  disabled={!catName.trim()}
                  style={{ flex: 1, backgroundColor: colors.primary, borderRadius: 8, padding: 10, alignItems: 'center', opacity: !catName.trim() ? 0.6 : 1 }}
                >
                  <Text style={{ color: colors.onColor, fontWeight: '600', fontSize: 14 }}>Crear</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => { setShowInlineCatCreate(false); setCatName('') }} style={{ padding: 10, alignItems: 'center' }}>
                  <Text style={{ color: colors.textSecondary, fontSize: 14 }}>Cancelar</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </>
      )}

      <Text style={{ color: colors.textSecondary, fontSize: 13, marginBottom: 8 }}>Unidad de medida</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 24 }}>
        {UNITS.map((unit) => (
          <TouchableOpacity
            key={unit}
            onPress={() => setExerciseUnit(unit)}
            style={{
              backgroundColor: exerciseUnit === unit ? colors.primary : colors.background,
              borderRadius: 12, paddingHorizontal: 20, paddingVertical: 12,
              borderWidth: 1, borderColor: exerciseUnit === unit ? colors.primary : colors.border,
            }}
          >
            <Text style={{ color: exerciseUnit === unit ? colors.onColor : colors.textSecondary, fontWeight: exerciseUnit === unit ? '600' : '400' }}>
              {UNIT_LABELS[unit]}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <TouchableOpacity onPress={handleCreateExercise} disabled={!exerciseName.trim() || creating} style={{ backgroundColor: colors.primary, borderRadius: 24, padding: 16, alignItems: 'center', marginBottom: 8, opacity: (!exerciseName.trim() || creating) ? 0.6 : 1 }}>
        <Text style={{ color: colors.onColor, fontWeight: '600' }}>{creating ? 'Creando…' : 'Crear ejercicio'}</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={handleClose} style={{ padding: 12, alignItems: 'center' }}>
        <Text style={{ color: colors.textSecondary }}>Cancelar</Text>
      </TouchableOpacity>
    </BottomSheetModal>
  )
}
