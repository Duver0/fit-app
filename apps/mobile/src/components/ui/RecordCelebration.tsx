import { useEffect, useMemo, useRef } from 'react'
import { AccessibilityInfo, Animated, Easing, StyleSheet, Text, useWindowDimensions, View } from 'react-native'
import { useUIStore } from '@/stores/uiStore'
import { useTheme } from '@/theme/ThemeProvider'

const PIECES = 36
const DURATION = 2400
const CONFETTI = ['#B83227', '#2C67A3', '#FDCB6E', '#55EFC4', '#6654AD', '#FF7675']

/** Confeti y aviso cuando alguien supera su marca. No bloquea los toques. */
export function RecordCelebration() {
  const record = useUIStore((s) => s.record)
  const clearRecord = useUIStore((s) => s.clearRecord)
  const { colors } = useTheme()
  const { width, height } = useWindowDimensions()
  const progress = useRef(new Animated.Value(0)).current

  const pieces = useMemo(
    () =>
      Array.from({ length: PIECES }, (_, i) => ({
        left: Math.random() * width,
        drift: (Math.random() - 0.5) * 160,
        delay: Math.random() * 0.25,
        turns: 1 + Math.random() * 3,
        color: CONFETTI[i % CONFETTI.length],
      })),
    // Un reparto nuevo por récord.
    [record?.id, width],
  )

  useEffect(() => {
    if (!record) return
    let active = true
    progress.setValue(0)
    AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then((reduced) => {
        if (!active) return
        // Con menos movimiento solo se muestra el aviso, quieto.
        if (reduced) progress.setValue(-1)
        else
          Animated.timing(progress, {
            toValue: 1,
            duration: DURATION,
            easing: Easing.linear,
            useNativeDriver: true,
          }).start()
      })
    const timeout = setTimeout(clearRecord, DURATION)
    return () => {
      active = false
      clearTimeout(timeout)
    }
  }, [record, progress, clearRecord])

  if (!record) return null

  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { zIndex: 9999, overflow: 'hidden' }]}>
      {pieces.map((piece, i) => (
        <Animated.View
          key={i}
          style={{
            position: 'absolute',
            left: piece.left,
            top: -20,
            width: 9,
            height: 14,
            borderRadius: 2,
            backgroundColor: piece.color,
            transform: [
              {
                translateY: progress.interpolate({
                  inputRange: [0, piece.delay, 1],
                  outputRange: [0, 0, height + 60],
                  extrapolate: 'clamp',
                }),
              },
              { translateX: progress.interpolate({ inputRange: [0, 1], outputRange: [0, piece.drift], extrapolate: 'clamp' }) },
              { rotate: progress.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${piece.turns * 360}deg`], extrapolate: 'clamp' }) },
            ],
          }}
        />
      ))}
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 }}>
        <View
          accessibilityRole="alert"
          style={{
            backgroundColor: colors.surface,
            borderRadius: 24,
            borderWidth: 2,
            borderColor: colors.primaryText,
            paddingVertical: 20,
            paddingHorizontal: 28,
            alignItems: 'center',
          }}
        >
          <Text style={{ color: colors.primaryText, fontSize: 26, fontWeight: '800' }}>¡Nuevo récord!</Text>
          <Text style={{ color: colors.text, fontSize: 16, marginTop: 4, textAlign: 'center' }}>{record.message}</Text>
        </View>
      </View>
    </View>
  )
}
