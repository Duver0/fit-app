import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Switch,
} from 'react-native'
import { Image } from 'expo-image'
import { Ionicons } from '@expo/vector-icons'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake'
import { useTheme } from '@/theme/ThemeProvider'
import { useTimerStore, RestMode } from '@/stores/timerStore'
import { useCoreTimer, TimerConfig, segmentLabel, allowedRestModes, normalizeRestMode } from '@/hooks/useCoreTimer'
import { PlanPreview } from '@/components/timer/PlanPreview'
import { ProposedExercise } from '@/components/timer/ProposedExercise'
import { buildPlan, swapExercise, workSlots } from '@/utils/corePlan'
import { corePhotos } from '@/constants/coreExercises'
import ConfirmModal from '@/components/ui/ConfirmModal'
import { showSuccessToast, showErrorToast } from '@/lib/toast'

// ---------------------------------------------------------------------------
// Helpers de formato
// ---------------------------------------------------------------------------

function formatTime(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds))
  const mm = Math.floor(s / 60).toString().padStart(2, '0')
  const ss = (s % 60).toString().padStart(2, '0')
  return `${mm}:${ss}`
}

function formatTotal(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds))
  const mm = Math.floor(s / 60).toString().padStart(2, '0')
  const ss = (s % 60).toString().padStart(2, '0')
  return `${mm}:${ss}`
}

// ---------------------------------------------------------------------------
// Stepper reutilizable
// ---------------------------------------------------------------------------

interface StepperProps {
  label: string
  valueLabel: string
  onDecrement: () => void
  onIncrement: () => void
  disabled?: boolean
  color: string
}

function Stepper({ label, valueLabel, onDecrement, onIncrement, disabled, color }: StepperProps) {
  const { colors } = useTheme()
  return (
    <View style={{ alignItems: 'center', flex: 1 }}>
      <Text style={{ color: colors.textSecondary, fontSize: 13, fontWeight: '600', marginBottom: 10 }}>
        {label}
      </Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <TouchableOpacity
          onPress={onDecrement}
          disabled={disabled}
          accessibilityRole="button"
          accessibilityLabel={`Reducir ${label.toLowerCase()}`}
          style={{
            width: 44,
            height: 44,
            borderRadius: 22,
            backgroundColor: colors.background,
            borderWidth: 1,
            borderColor: colors.border,
            justifyContent: 'center',
            alignItems: 'center',
            opacity: disabled ? 0.4 : 1,
          }}
        >
          <Ionicons name="remove" size={20} color={color} />
        </TouchableOpacity>

        <Text style={{ fontSize: 26, fontWeight: '800', color: color, minWidth: 48, textAlign: 'center' }}>
          {valueLabel}
        </Text>

        <TouchableOpacity
          onPress={onIncrement}
          disabled={disabled}
          accessibilityRole="button"
          accessibilityLabel={`Aumentar ${label.toLowerCase()}`}
          style={{
            width: 44,
            height: 44,
            borderRadius: 22,
            backgroundColor: colors.background,
            borderWidth: 1,
            borderColor: colors.border,
            justifyContent: 'center',
            alignItems: 'center',
            opacity: disabled ? 0.4 : 1,
          }}
        >
          <Ionicons name="add" size={20} color={color} />
        </TouchableOpacity>
      </View>
    </View>
  )
}

// ---------------------------------------------------------------------------
// Pantalla
// ---------------------------------------------------------------------------

export default function TimerScreen() {
  const { colors } = useTheme()
  const insets = useSafeAreaInsets()
  const settings = useTimerStore((s) => s.settings)
  const setTotalSeconds = useTimerStore((s) => s.setTotalSeconds)
  const setWorkSeconds = useTimerStore((s) => s.setWorkSeconds)
  const setIntervalSeconds = useTimerStore((s) => s.setIntervalSeconds)
  const setRestMode = useTimerStore((s) => s.setRestMode)

  const setProposeExercises = useTimerStore((s) => s.setProposeExercises)

  const [showFinishConfirm, setShowFinishConfirm] = useState(false)

  // Config del timer construida a partir del store
  const config: TimerConfig = useMemo(
    () => ({
      totalTime: settings.totalSeconds,
      workTime: settings.workSeconds,
      intervalTime: settings.intervalSeconds,
      restMode: settings.restMode,
      restTime: 30,
    }),
    [settings],
  )

  const timer = useCoreTimer(config)

  // Ejercicios propuestos: uno por hueco de trabajo. Se rehacen al cambiar los
  // tiempos (solo posible antes de empezar) y al terminar cada sesión.
  const proposing = settings.proposeExercises !== false
  const slotsKey = JSON.stringify(workSlots(timer.segments))
  const [plan, setPlan] = useState(() => buildPlan(JSON.parse(slotsKey)))
  const shufflePlan = useCallback(() => setPlan(buildPlan(JSON.parse(slotsKey))), [slotsKey])
  useEffect(shufflePlan, [shufflePlan])
  const swapAt = (index: number) => setPlan((current) => swapExercise(current, index))

  // En el trabajo se muestra el actual y en los descansos largos, el siguiente.
  // En los intervalos solo se ve el tiempo.
  const isWork = timer.currentSegment?.type === 'work'
  const planIndex = (timer.currentSegment?.exercise ?? 1) - (isWork ? 1 : 0)
  const planItem = proposing && timer.currentSegment?.type !== 'interval' ? plan[planIndex] : undefined

  // Se cargan las fotos por adelantado para que no aparezcan tarde.
  useEffect(() => {
    if (!proposing) return
    const urls = plan.flatMap(({ exercise }) => corePhotos(exercise) ?? [])
    if (urls.length > 0) Image.prefetch(urls)
  }, [plan, proposing])

  const totalMin = Math.floor(settings.totalSeconds / 60)

  // Modos de descanso permitidos para la duración base + autocorrección
  // silenciosa (sin toast) cuando la duración deja inválido el modo actual.
  const allowedModes = useMemo(
    () => allowedRestModes(settings.totalSeconds),
    [settings.totalSeconds],
  )

  useEffect(() => {
    const normalized = normalizeRestMode(settings.totalSeconds, settings.restMode)
    if (normalized !== settings.restMode) {
      setRestMode(normalized)
    }
  }, [settings.totalSeconds, settings.restMode, setRestMode])

  // Al finalizar el tiempo: toast de celebración y vuelta
  // automática a la configuración inicial (sin pantalla intermedia).
  useEffect(() => {
    if (timer.status === 'finished') {
      showSuccessToast('¡Rutina completada! 🎉')
      timer.reset()
      shufflePlan()
    }
  }, [timer.status, timer.reset, shufflePlan])

  // Mantener la pantalla encendida solo mientras corre la rutina
  // (cuenta atrás + ejercicio), como cuando se mira un video.
  // En pausa/fin/config se libera para no gastar batería.
  // En web (PWA) usa la Wake Lock API: si el navegador libera el lock
  // al ocultar la pestaña, se re-activa al volver si la rutina sigue corriendo.
  useEffect(() => {
    const tag = 'core-timer'
    if (timer.status === 'running' || timer.status === 'countdown') {
      activateKeepAwakeAsync(tag).catch(() => {})
      const onVisible = () => {
        if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
          activateKeepAwakeAsync(tag).catch(() => {})
        }
      }
      if (typeof document !== 'undefined') {
        document.addEventListener('visibilitychange', onVisible)
      }
      return () => {
        if (typeof document !== 'undefined') {
          document.removeEventListener('visibilitychange', onVisible)
        }
        deactivateKeepAwake(tag).catch(() => {})
      }
    }
    deactivateKeepAwake(tag).catch(() => {})
    return undefined
  }, [timer.status])

  // Preview de sesión: base + descansos (los descansos alargan la sesión).
  const sessionTotal = useMemo(
    () => timer.segments.reduce((a, s) => a + s.duration, 0),
    [timer.segments],
  )

  // Función de color según fase
  const phaseColor =
    timer.currentSegment?.type === 'work'
      ? colors.primaryText
      : timer.currentSegment?.type === 'rest'
      ? colors.accentText
      : colors.warningText

  const handleChangeTotal = (delta: number) => {
    const next = Math.min(60, Math.max(1, totalMin + delta))
    setTotalSeconds(next * 60)
  }

  const handleStart = () => {
    // Validación mínima
    if (settings.totalSeconds <= 0) {
      showErrorToast('Configura un tiempo total válido')
      return
    }
    if (settings.workSeconds <= 0) {
      showErrorToast('El tiempo de trabajo debe ser mayor a 0')
      return
    }
    timer.start()
  }

  const handleConfirmFinish = () => {
    setShowFinishConfirm(false)
    timer.reset()
    shufflePlan()
  }

  // Modo inactivo: configuración (compacto, sin scroll en pantallas típicas)
  if (timer.status === 'idle') {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <ScrollView
          contentContainerStyle={{ padding: 16, paddingTop: insets.top + 14, paddingBottom: 24 }}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={{ fontSize: 22, fontWeight: '800', color: colors.text, textAlign: 'center', marginTop: 0 }}>
            Timer de Core
          </Text>

          {/* Preview del tiempo total (sesión = base + descansos) */}
          <View style={{
            alignSelf: 'center',
            width: 124,
            height: 124,
            borderRadius: 62,
            backgroundColor: colors.surface,
            borderWidth: 5,
            borderColor: colors.primary,
            justifyContent: 'center',
            alignItems: 'center',
            marginTop: 10,
            marginBottom: 14,
            shadowColor: colors.text,
            shadowOffset: { width: 0, height: 6 },
            shadowOpacity: 0.12,
            shadowRadius: 12,
            elevation: 4,
          }}>
            <Text style={{ color: colors.textSecondary, fontSize: 11, fontWeight: '600' }}>
              TIEMPO TOTAL
            </Text>
            <Text style={{ color: colors.primaryText, fontSize: 32, fontWeight: '800', fontVariant: ['tabular-nums'] as const, marginTop: 2 }}>
              {formatTotal(sessionTotal)}
            </Text>
          </View>

          {/* Configuradores */}
          <View style={{
            backgroundColor: colors.surface,
            borderRadius: 20,
            borderWidth: 1,
            borderColor: colors.border,
            padding: 14,
            paddingTop: 14,
          }}>
            <Stepper
              label="Tiempo total (min)"
              valueLabel={`${totalMin}`}
              onDecrement={() => handleChangeTotal(-1)}
              onIncrement={() => handleChangeTotal(1)}
              color={colors.text}
            />

            <View style={{ height: 1, backgroundColor: colors.border, marginVertical: 12 }} />

            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Stepper
                label="Trabajo (s)"
                valueLabel={`${settings.workSeconds}`}
                onDecrement={() => setWorkSeconds(Math.max(5, settings.workSeconds - 5))}
                onIncrement={() => setWorkSeconds(Math.min(60, settings.workSeconds + 5))}
                color={colors.primaryText}
              />
              <Stepper
                label="Intervalo (s)"
                valueLabel={`${settings.intervalSeconds}`}
                onDecrement={() => setIntervalSeconds(Math.max(3, settings.intervalSeconds - 1))}
                onIncrement={() => setIntervalSeconds(Math.min(15, settings.intervalSeconds + 1))}
                color={colors.warningText}
              />
            </View>

            <View style={{ height: 1, backgroundColor: colors.border, marginVertical: 12 }} />

            <View style={{ gap: 8 }}>
              {(
                [
                  { key: 'none', label: 'Sin descansos', hint: 'Solo trabajo e intervalo', blockedHint: null },
                  { key: 'half', label: 'Mitad', hint: '1 descanso a la mitad de la sesión', blockedHint: 'Requiere 2 min o más' },
                  { key: 'thirds', label: 'Tercios', hint: '2 descansos repartiendo el tiempo en 3', blockedHint: 'Requiere 3 min o más' },
                ] as { key: RestMode; label: string; hint: string; blockedHint: string | null }[]
              ).map((opt) => {
                const active = settings.restMode === opt.key
                const enabled = allowedModes.includes(opt.key)
                return (
                  <TouchableOpacity
                    key={opt.key}
                    onPress={() => enabled && setRestMode(opt.key)}
                    disabled={!enabled}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: active, disabled: !enabled }}
                    accessibilityLabel={opt.label}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      borderRadius: 14,
                      borderWidth: 1.5,
                      borderColor: active ? colors.accentText : colors.border,
                      backgroundColor: active ? `${colors.accent}14` : colors.background,
                      paddingHorizontal: 14,
                      paddingVertical: 12,
                      opacity: enabled ? 1 : 0.45,
                    }}
                  >
                    <Ionicons
                      name={active ? 'radio-button-on' : 'radio-button-off'}
                      size={20}
                      color={active ? colors.accentText : colors.textSecondary}
                    />
                    <View style={{ marginLeft: 10, flex: 1 }}>
                      <Text style={{ color: colors.text, fontSize: 15, fontWeight: '600' }}>
                        {opt.label}
                      </Text>
                      <Text style={{ color: colors.textSecondary, fontSize: 12, marginTop: 1 }}>
                        {enabled ? opt.hint : opt.blockedHint}
                      </Text>
                    </View>
                  </TouchableOpacity>
                )
              })}
            </View>
          </View>

          {/* Proponer ejercicios */}
          <View style={{
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: colors.surface,
            borderRadius: 20,
            borderWidth: 1,
            borderColor: colors.border,
            paddingHorizontal: 14,
            paddingVertical: 10,
            marginTop: 12,
          }}>
            <View style={{ flex: 1, marginRight: 12 }}>
              <Text style={{ color: colors.text, fontSize: 15, fontWeight: '600' }}>Proponer ejercicios</Text>
              <Text style={{ color: colors.textSecondary, fontSize: 13, marginTop: 1 }}>
                {proposing ? 'Míralos o cámbialos más abajo' : 'Solo se mostrará el tiempo'}
              </Text>
            </View>
            <Switch
              value={proposing}
              onValueChange={setProposeExercises}
              accessibilityLabel="Proponer ejercicios"
              trackColor={{ true: colors.primary, false: colors.border }}
              thumbColor="#FFFFFF"
              // En web el color del botón activo va aparte.
              {...{ activeThumbColor: '#FFFFFF' }}
            />
          </View>

          {/* Botón iniciar grande */}
          <TouchableOpacity
            onPress={handleStart}
            accessibilityRole="button"
            accessibilityLabel="Iniciar entrenamiento"
            style={{
              marginTop: 16,
              height: 62,
              borderRadius: 31,
              backgroundColor: colors.primary,
              justifyContent: 'center',
              alignItems: 'center',
              flexDirection: 'row',
              gap: 10,
              shadowColor: colors.primary,
              shadowOffset: { width: 0, height: 6 },
              shadowOpacity: 0.35,
              shadowRadius: 10,
              elevation: 6,
            }}
          >
            <Ionicons name="play" size={26} color="#1A1A1A" />
            <Text style={{ color: '#1A1A1A', fontSize: 20, fontWeight: '800' }}>
              INICIAR
            </Text>
          </TouchableOpacity>

          {proposing && <PlanPreview plan={plan} onShuffle={shufflePlan} onSwap={swapAt} />}
        </ScrollView>
      </View>
    )
  }

  // Modo countdown (cuenta atrás de 3 antes de arrancar)
  if (timer.status === 'countdown') {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background, padding: 20, paddingTop: insets.top + 20, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: colors.textSecondary, fontSize: 16, fontWeight: '600', textAlign: 'center' }}>
          Prepárate…
        </Text>

        <View style={{
          width: proposing ? 140 : 220,
          height: proposing ? 140 : 220,
          borderRadius: 110,
          backgroundColor: colors.surface,
          borderWidth: 8,
          borderColor: colors.primary,
          justifyContent: 'center',
          alignItems: 'center',
          marginTop: 28,
          shadowColor: colors.text,
          shadowOffset: { width: 0, height: 8 },
          shadowOpacity: 0.15,
          shadowRadius: 14,
          elevation: 5,
        }}>
          <Text style={{ color: colors.primaryText, fontSize: proposing ? 64 : 90, fontWeight: '800', fontVariant: ['tabular-nums'] as const }}>
            {timer.countdown}
          </Text>
        </View>

        <Text style={{ color: colors.textSecondary, fontSize: 14, textAlign: 'center', marginTop: 20 }}>
          El ejercicio arranca en {timer.countdown}…
        </Text>

        {proposing && plan[0] && (
          <View style={{ marginTop: 24 }}>
            <ProposedExercise item={plan[0]} />
          </View>
        )}
      </View>
    )
  }

  // Modo en progreso / pausado
  // (al finalizar, un efecto vuelve solo a la configuración con un toast)
  const isPaused = timer.status === 'paused'

  // Muestra el progreso global como barra
  const progressPercent = Math.min(100, Math.max(0, timer.globalProgress * 100))

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ padding: 20, paddingTop: insets.top + 16 }}
    >
      {/* Encabezado de estado */}
      <Text style={{ color: colors.textSecondary, fontSize: 13, fontWeight: '600', textAlign: 'center', marginTop: 0 }}>
        {isPaused ? 'ENTRENAMIENTO EN PAUSA' : 'ESFUÉRZATE 💪'}
      </Text>

      {/* Número de ejercicio / fase */}
      <Text style={{ fontSize: 20, fontWeight: '800', color: phaseColor, textAlign: 'center', marginTop: 6 }}>
        {timer.currentSegment
          ? timer.currentSegment.type === 'work'
            ? `EJERCICIO ${timer.currentSegment.exercise}`
            : segmentLabel(timer.currentSegment.type)
          : ''}
      </Text>

      {planItem ? (
        <View style={{ marginTop: 10 }}>
          <Text style={{
            color: phaseColor,
            fontSize: 84,
            lineHeight: 92,
            fontWeight: '800',
            textAlign: 'center',
            fontVariant: ['tabular-nums'] as const,
          }}>
            {formatTime(timer.segRemaining)}
          </Text>
          <ProposedExercise
            item={planItem}
            upcoming={!isWork}
            // Con un lado ya hecho no se puede cambiar: el otro quedaría sin trabajar.
            onSwap={planItem.side === 'derecho' ? undefined : () => swapAt(planIndex)}
          />
        </View>
      ) : (
      /* Timer grande (legible a distancia) */
      <View style={{
        alignSelf: 'center',
        width: 330,
        height: 330,
        borderRadius: 165,
        maxWidth: '100%',
        backgroundColor: colors.surface,
        borderWidth: 10,
        borderColor: phaseColor,
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: 16,
        shadowColor: colors.text,
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.15,
        shadowRadius: 14,
        elevation: 5,
      }}>
        <Text style={{
          color: phaseColor,
          fontSize: 80,
          fontWeight: '800',
          fontVariant: ['tabular-nums'] as const,
        }}>
          {formatTime(timer.segRemaining)}
        </Text>
        <Text style={{ color: colors.textSecondary, fontSize: 14, marginTop: 6 }}>
          {timer.currentSegment?.type === 'work'
            ? `Quedan en este ejercicio`
            : `Quedan en este ${segmentLabel(timer.currentSegment?.type || 'interval').toLowerCase()}`}
        </Text>
      </View>
      )}

      {/* Barra de progreso global */}
      <View style={{
        marginTop: 20,
        height: 10,
        borderRadius: 5,
        backgroundColor: colors.border,
        overflow: 'hidden',
      }}>
        <View style={{
          width: `${progressPercent}%`,
          height: '100%',
          backgroundColor: colors.primary,
        }} />
      </View>
      <Text style={{ color: colors.textSecondary, fontSize: 13, textAlign: 'center', marginTop: 10 }}>
        {timer.totalWorkSegments > 0 && timer.currentSegment?.type === 'work'
          ? `Ejercicio ${timer.currentSegment.exercise} de ${timer.totalWorkSegments}`
          : `Tiempo restante total: ${formatTotal(timer.globalRemaining)}`}
      </Text>

      {/* Controles */}
      <View style={{ marginTop: 20, gap: 12 }}>
        {isPaused ? (
          <TouchableOpacity
            onPress={timer.resume}
            accessibilityRole="button"
            accessibilityLabel="Reanudar entrenamiento"
            style={{
              height: 64,
              borderRadius: 32,
              backgroundColor: colors.success,
              justifyContent: 'center',
              alignItems: 'center',
              flexDirection: 'row',
              gap: 8,
            }}
          >
            <Ionicons name="play" size={26} color="#1A1A1A" />
            <Text style={{ color: '#1A1A1A', fontSize: 20, fontWeight: '800' }}>REANUDAR</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            onPress={timer.pauseAndLock}
            accessibilityRole="button"
            accessibilityLabel="Pausar entrenamiento"
            style={{
              height: 64,
              borderRadius: 32,
              backgroundColor: colors.warning,
              justifyContent: 'center',
              alignItems: 'center',
              flexDirection: 'row',
              gap: 8,
            }}
          >
            <Ionicons name="pause" size={26} color="#1A1A1A" />
            <Text style={{ color: '#1A1A1A', fontSize: 20, fontWeight: '800' }}>PAUSAR</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          onPress={() => setShowFinishConfirm(true)}
          accessibilityRole="button"
          accessibilityLabel="Finalizar entrenamiento"
          style={{
            height: 52,
            borderRadius: 26,
            backgroundColor: 'transparent',
            borderWidth: 1,
            borderColor: colors.error,
            justifyContent: 'center',
            alignItems: 'center',
          }}
        >
          <Text style={{ color: colors.errorText, fontSize: 16, fontWeight: '700' }}>
            Finalizar y salir
          </Text>
        </TouchableOpacity>
      </View>

      {/* Confirmación de finalizar (descarta progreso) */}
      <ConfirmModal
        visible={showFinishConfirm}
        title="¿Finalizar entrenamiento?"
        message="Se descartará el progreso y volverás a la configuración."
        confirmLabel="Finalizar"
        cancelLabel="Cancelar"
        confirmDestructive
        onConfirm={handleConfirmFinish}
        onCancel={() => setShowFinishConfirm(false)}
      />
    </ScrollView>
  )
}
