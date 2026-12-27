import { useEffect, useRef, useState } from 'react'
import { Animated, Platform, Pressable, Text, TouchableOpacity, Vibration, View } from 'react-native'
import { useTheme } from '@/theme/ThemeProvider'
import { formatNumber } from '@/utils/format'
import { addPlate, platesFor, type PlateSet } from '@/utils/plates'

/** Colores de disco, del más pesado al más ligero. Todos se leen con texto blanco. */
const PLATE_COLORS = ['#B83227', '#2C67A3', '#855600', '#2A6B4A', '#6654AD', '#56626A']
const PLATE_HEIGHTS = [92, 80, 68, 56, 46, 38]
const BAR_CENTER = 84

interface LoadedPlate {
  id: number
  value: number
}

interface PlateLoaderProps {
  total: number
  onChange: (total: number) => void
  set: PlateSet
  /** Unidad para los lectores de pantalla ("kg", "reps"…). */
  unitLabel: string
}

function Plate({ value, index, width, onPress, label }: { value: number; index: number; width: number; onPress: () => void; label: string }) {
  const enter = useRef(new Animated.Value(0)).current
  useEffect(() => {
    Animated.spring(enter, { toValue: 1, friction: 5, tension: 90, useNativeDriver: true }).start()
  }, [enter])

  return (
    <Animated.View style={{ transform: [{ scale: enter }] }}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={label}
        testID={`disco-puesto-${value}`}
        style={{
          width,
          height: PLATE_HEIGHTS[index],
          borderRadius: Math.min(5, width / 2),
          backgroundColor: PLATE_COLORS[index],
          marginHorizontal: 1,
        }}
      />
    </Animated.View>
  )
}

/** Barra que se carga tocando discos. Tocar un disco puesto lo quita. */
export function PlateLoader({ total, onChange, set, unitLabel }: PlateLoaderProps) {
  const { colors } = useTheme()
  const nextId = useRef(0)
  const withIds = (values: number[]): LoadedPlate[] => values.map((value) => ({ id: nextId.current++, value }))
  const [loaded, setLoaded] = useState<LoadedPlate[]>(() => withIds(platesFor(total, set)))
  /** Último total que salió de aquí: si llega otro, se escribió a mano. */
  const emitted = useRef(total)

  useEffect(() => {
    if (emitted.current === total) return
    emitted.current = total
    setLoaded(withIds(platesFor(total, set)))
  }, [total])

  useEffect(() => {
    setLoaded(withIds(platesFor(total, set)))
    // Solo al cambiar de barra o de unidad.
  }, [set.bar, set.plates])

  const change = (next: LoadedPlate[], difference: number) => {
    // En iPhone la vibración mínima es larga y molesta.
    if (Platform.OS !== 'ios') Vibration.vibrate(10)
    const nextTotal = addPlate(total, difference, set)
    emitted.current = nextTotal
    setLoaded(next)
    onChange(nextTotal)
  }
  const add = (value: number) =>
    change([...loaded, { id: nextId.current++, value }].sort((a, b) => b.value - a.value), value)
  const remove = (plate: LoadedPlate) => change(loaded.filter((p) => p.id !== plate.id), -plate.value)

  const hasBar = set.sides === 2
  const width = Math.max(5, Math.min(16, Math.floor((hasBar ? 105 : 270) / Math.max(loaded.length, 1)) - 2))
  const side = (plates: LoadedPlate[], key: string) => (
    <View key={key} style={{ flexDirection: 'row', alignItems: 'center' }}>
      {plates.map((plate) => (
        <Plate
          key={plate.id}
          value={plate.value}
          index={set.plates.indexOf(plate.value)}
          width={width}
          onPress={() => remove(plate)}
          label={`Quitar disco de ${formatNumber(plate.value, 2)} ${unitLabel}`}
        />
      ))}
    </View>
  )

  return (
    <View>
      <View style={{ height: 100, alignItems: 'center', justifyContent: 'center' }}>
        <View
          style={{
            position: 'absolute',
            width: hasBar ? '100%' : Math.max(120, loaded.length * (width + 2) + 40),
            maxWidth: '100%',
            height: 8,
            borderRadius: 4,
            backgroundColor: colors.textSecondary,
          }}
        />
        {hasBar ? (
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            {/* Los más pesados van por dentro, junto al centro. */}
            <View style={{ flex: 1, alignItems: 'flex-end' }}>{side([...loaded].reverse(), 'izquierda')}</View>
            <View style={{ width: BAR_CENTER }} />
            <View style={{ flex: 1, alignItems: 'flex-start' }}>{side(loaded, 'derecha')}</View>
          </View>
        ) : (
          side(loaded, 'centro')
        )}
      </View>

      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 8 }}>
        {set.plates.map((value, i) => (
          <TouchableOpacity
            key={value}
            onPress={() => add(value)}
            accessibilityRole="button"
            accessibilityLabel={`Poner disco de ${formatNumber(value, 2)} ${unitLabel}`}
            style={{
              flex: 1,
              maxWidth: 58,
              aspectRatio: 1,
              borderRadius: 999,
              backgroundColor: PLATE_COLORS[i],
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Text style={{ color: '#FFFFFF', fontSize: 16, fontWeight: '800' }}>{formatNumber(value, 2)}</Text>
          </TouchableOpacity>
        ))}
      </View>
      <Text style={{ color: colors.textSecondary, fontSize: 13, textAlign: 'center', marginTop: 8 }}>
        {hasBar ? 'Va a los dos lados. ' : ''}Toca un disco puesto para quitarlo.
      </Text>
    </View>
  )
}
