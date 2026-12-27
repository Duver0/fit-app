import { useEffect, useState, useCallback } from 'react'
import { AppState, View, Text, TouchableOpacity } from 'react-native'
import { Stack } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { ApolloProvider, useQuery } from '@apollo/client'
import { ThemeProvider } from '@/theme/ThemeProvider'
import { client } from '@/lib/apollo'
import { ME_QUERY } from '@/graphql'
import { renewSessionIfNeeded } from '@/lib/session'
import { useAuthStore } from '@/stores/authStore'
import { ToastContainer } from '@/components/ui/Toast'
import { RecordCelebration } from '@/components/ui/RecordCelebration'
import { patchHistoryForBasePath } from '@/lib/historyPatch'
import { registerServiceWorker } from '@/lib/registerSW'
import PWAInstallButton from '@/components/PWAInstallButton'

// Refreshes the persisted user from the server whenever a session is active.
// Rendered INSIDE <ApolloProvider> so it can use useQuery. This keeps
// singleGroupAutoEnter in sync with the backend, so per-user
// preferences are applied automatically on cold start and after re-login.
// NOTE: routineEnabled se mantiene en ME_QUERY solo por compatibilidad con el
// backend y no se usa para visibilidad (la tab Rutina es fija para todos).
function UserSync() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)
  const updateUser = useAuthStore((state) => state.updateUser)
  const { data: meData } = useQuery(ME_QUERY, { skip: !isAuthenticated })
  useEffect(() => {
    if (meData?.me) updateUser(meData.me)
  }, [meData, updateUser])

  // Renueva el token al abrir la app y cada vez que vuelve al primer plano.
  useEffect(() => {
    if (!isAuthenticated) return
    renewSessionIfNeeded()
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') renewSessionIfNeeded()
    })
    return () => subscription.remove()
  }, [isAuthenticated])
  return null
}

// Fix client-side navigation on GitHub Pages subpath deployments.
// Must run before any navigation occurs.
if (typeof window !== 'undefined') {
  patchHistoryForBasePath()
}

export default function RootLayout() {
  const [updateAvailable, setUpdateAvailable] = useState(false)

  const handleSWUpdate = useCallback(() => {
    setUpdateAvailable(true)
  }, [])

  const handleRefresh = useCallback(() => {
    // Send SKIP_WAITING to the waiting SW, then the 'controllerchange'
    // event in registerSW.ts will trigger a reload.
    navigator.serviceWorker?.getRegistration()?.then((reg) => {
      reg?.waiting?.postMessage({ type: 'SKIP_WAITING' })
    })
    setUpdateAvailable(false)
  }, [])

  useEffect(() => {
    registerServiceWorker(handleSWUpdate)
  }, [handleSWUpdate])

  return (
    <ApolloProvider client={client}>
      <SafeAreaProvider>
        <ThemeProvider>
        <UserSync />
        <StatusBar style="auto" />
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="(auth)" />
          <Stack.Screen name="(app)" />
        </Stack>
        {/* PWA install button — shown on all screens, fixed position */}
        <PWAInstallButton />

        {/* Toast container — muestra notificaciones flotantes de error/éxito */}
        <ToastContainer />
        <RecordCelebration />

        {/* Update available banner */}
        {updateAvailable && (
          <View
            // @ts-expect-error - position:fixed is web-only but correct for this overlay
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              zIndex: 10000,
              backgroundColor: '#FF6B35',
              paddingHorizontal: 16,
              paddingVertical: 12,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <Text style={{ color: '#fff', fontSize: 14, fontWeight: '600', flex: 1 }}>
              Nueva versión disponible
            </Text>
            <TouchableOpacity
              onPress={handleRefresh}
              style={{
                backgroundColor: '#fff',
                borderRadius: 16,
                paddingHorizontal: 16,
                paddingVertical: 6,
              }}
            >
              <Text style={{ color: '#FF6B35', fontWeight: '700', fontSize: 13 }}>
                Actualizar
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </ThemeProvider>
      </SafeAreaProvider>
    </ApolloProvider>
  )
}
